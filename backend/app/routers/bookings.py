import csv
from datetime import date, datetime, timezone
from io import StringIO
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response, StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.models import (
    Availability,
    Booking,
    BookingItem,
    PlatformSetting,
    Review,
    ServicePackage,
    User,
    VendorProfile,
)
from app.schemas.schemas import (
    BookingCancelRequest,
    BookingCreate,
    BookingItemOut,
    BookingNoteIn,
    BookingOut,
    BookingPaymentSimRequest,
    BookingRescheduleRequest,
    BookingStatusUpdate,
)
from app.services.notifications import notify_user
from app.services.pdf_export import generate_booking_pdf
from app.services.ics_export import generate_booking_ics

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])

VALID_BOOKING_TRANSITIONS = {
    "Requested": {"Under Review", "Quotation Sent", "Confirmed", "Rejected", "Cancelled"},
    "Under Review": {"Quotation Sent", "Confirmed", "Rejected", "Cancelled"},
    "Quotation Sent": {"Confirmed", "Rejected", "Cancelled"},
    "Confirmed": {"In Progress", "Completed", "Cancelled"},
    "In Progress": {"Completed", "Cancelled"},
    "Completed": set(),
    "Cancelled": set(),
    "Rejected": set(),
}


def _booking_to_out(b: Booking, db: Session) -> BookingOut:
    has_rev = db.query(Review).filter(Review.booking_id == b.id).first() is not None
    return BookingOut(
        id=b.id,
        booking_code=b.booking_code,
        customer_id=b.customer_id,
        customer_name=b.customer.full_name if b.customer else "",
        customer_email=b.customer.email if b.customer else "",
        customer_phone=b.customer.phone if b.customer else None,
        vendor_id=b.vendor_id,
        vendor_name=b.vendor.business_name if b.vendor else "",
        vendor_city=b.vendor.city if b.vendor else "",
        vendor_cover_image=b.vendor.cover_image_url if b.vendor else None,
        package_id=b.package_id,
        package_name=b.package.name if b.package else None,
        event_type=b.event_type,
        event_date=b.event_date,
        event_location=b.event_location,
        guest_count=b.guest_count,
        required_services=b.required_services or [],
        additional_requirements=b.additional_requirements,
        budget=b.budget,
        quoted_amount=b.quoted_amount,
        total_amount=b.total_amount,
        status=b.status,
        cancellation_reason=b.cancellation_reason,
        rejection_reason=b.rejection_reason,
        payment_simulation_status=b.payment_simulation_status,
        status_history=b.status_history or [],
        is_sample_data=b.is_sample_data,
        has_review=has_rev,
        items=[BookingItemOut.model_validate(it) for it in b.items],
        created_at=b.created_at,
        updated_at=b.updated_at,
    )


def check_vendor_date_available(db: Session, vendor_id: int, event_date: date, exclude_booking_id: Optional[int] = None) -> None:
    blocked = (
        db.query(Availability)
        .filter(
            Availability.vendor_id == vendor_id,
            Availability.date == event_date,
            Availability.status.in_(["blocked", "booked"]),
        )
        .first()
    )
    if blocked:
        if exclude_booking_id and blocked.booking_id == exclude_booking_id:
            return
        raise HTTPException(
            status_code=409,
            detail=f"Vendor is unavailable on {event_date.isoformat()} ({blocked.note or blocked.status}). Please choose another date.",
        )

    q = db.query(Booking).filter(
        Booking.vendor_id == vendor_id,
        Booking.event_date == event_date,
        Booking.status.in_(["Confirmed", "In Progress"]),
    )
    if exclude_booking_id:
        q = q.filter(Booking.id != exclude_booking_id)
    if q.first():
        raise HTTPException(
            status_code=409,
            detail=f"Vendor already has a confirmed booking on {event_date.isoformat()}.",
        )


def lock_vendor_date(db: Session, vendor_id: int, event_date: date, booking: Booking) -> None:
    avail = (
        db.query(Availability)
        .filter(Availability.vendor_id == vendor_id, Availability.date == event_date)
        .first()
    )
    if avail:
        avail.status = "booked"
        avail.note = f"Confirmed booking {booking.booking_code}"
        avail.booking_id = booking.id
    else:
        db.add(
            Availability(
                vendor_id=vendor_id,
                date=event_date,
                status="booked",
                note=f"Confirmed booking {booking.booking_code}",
                booking_id=booking.id,
            )
        )


@router.post("", response_model=BookingOut, status_code=201)
def create_booking(
    payload: BookingCreate,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    if payload.event_date < date.today():
        raise HTTPException(status_code=400, detail="Event date cannot be in the past.")

    vp = db.query(VendorProfile).filter(VendorProfile.id == payload.vendor_id).first()
    if not vp or vp.approval_status != "approved":
        raise HTTPException(status_code=404, detail="Approved vendor not found.")

    if vp.max_capacity and payload.guest_count > vp.max_capacity:
        raise HTTPException(
            status_code=400,
            detail=f"Guest count ({payload.guest_count}) exceeds {vp.business_name}'s maximum capacity of {vp.max_capacity} guests.",
        )

    check_vendor_date_available(db, vp.id, payload.event_date)

    pkg = None
    total_amount = payload.budget
    if payload.package_id:
        pkg = (
            db.query(ServicePackage)
            .filter(ServicePackage.id == payload.package_id, ServicePackage.vendor_id == vp.id)
            .first()
        )
        if not pkg:
            raise HTTPException(status_code=404, detail="Selected service package does not belong to this vendor.")
        total_amount = pkg.price

    code = f"ES-{datetime.now().year}-{uuid.uuid4().hex[:5].upper()}"
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    booking = Booking(
        booking_code=code,
        customer_id=current_user.id,
        vendor_id=vp.id,
        package_id=pkg.id if pkg else None,
        event_type=payload.event_type.strip(),
        event_date=payload.event_date,
        event_location=payload.event_location.strip(),
        guest_count=payload.guest_count,
        required_services=payload.required_services,
        additional_requirements=payload.additional_requirements,
        budget=payload.budget,
        total_amount=total_amount,
        status="Requested",
        status_history=[
            {
                "status": "Requested",
                "actor_role": "customer",
                "note": "Booking request submitted",
                "timestamp": now_iso,
            }
        ],
        is_sample_data=False,
    )
    db.add(booking)
    db.flush()

    db.add(
        BookingItem(
            booking_id=booking.id,
            package_id=pkg.id if pkg else None,
            title=pkg.name if pkg else f"{payload.event_type} Custom Inquiry",
            quantity=1,
            unit_price=total_amount,
            total_price=total_amount,
        )
    )

    notify_user(
        db,
        vp.user_id,
        "New Booking Request",
        f"{current_user.full_name} requested {booking.event_type} on {booking.event_date.isoformat()} ({booking.booking_code}).",
        notif_type="booking",
        link_url="/vendor/bookings",
    )
    notify_user(
        db,
        current_user.id,
        "Booking Request Submitted",
        f"Your request {booking.booking_code} has been sent to {vp.business_name}.",
        notif_type="booking",
        link_url="/bookings",
    )

    db.commit()
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking.id)
        .first()
    )
    return _booking_to_out(booking, db)


@router.get("/my", response_model=List[BookingOut])
def get_customer_bookings(
    status: Optional[str] = None,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.customer_id == current_user.id)
    )
    if status and status != "All":
        q = q.filter(Booking.status == status)
    rows = q.order_by(Booking.created_at.desc()).all()
    return [_booking_to_out(b, db) for b in rows]


@router.get("/my/summary")
def get_customer_spending_summary(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    """Aggregate committed vs pending celebration spend and breakdown by event type."""
    rows = db.query(Booking).filter(Booking.customer_id == current_user.id).all()
    today = date.today()
    committed_statuses = {"Confirmed", "In Progress", "Completed"}
    pending_statuses = {"Requested", "Under Review", "Quotation Sent"}

    total_committed = sum(float(b.total_amount or 0) for b in rows if b.status in committed_statuses)
    pending_value = sum(float(b.total_amount or 0) for b in rows if b.status in pending_statuses)
    simulated_paid_count = sum(
        1 for b in rows if b.payment_simulation_status in ("deposit_simulated", "paid_simulated")
    )
    upcoming_events = sum(
        1
        for b in rows
        if b.status not in ("Cancelled", "Rejected", "Completed") and b.event_date >= today
    )

    by_type = {}
    for b in rows:
        if b.status in ("Cancelled", "Rejected"):
            continue
        key = b.event_type or "Celebration"
        by_type.setdefault(key, {"event_type": key, "bookings_count": 0, "total_amount": 0.0})
        by_type[key]["bookings_count"] += 1
        by_type[key]["total_amount"] += float(b.total_amount or 0)

    breakdown = sorted(by_type.values(), key=lambda x: (-x["total_amount"], -x["bookings_count"]))
    return {
        "total_committed": round(total_committed, 2),
        "pending_value": round(pending_value, 2),
        "simulated_paid_count": simulated_paid_count,
        "upcoming_events": upcoming_events,
        "spend_by_event_type": breakdown,
    }


@router.get("/vendor", response_model=List[BookingOut])
def get_vendor_bookings(
    status: Optional[str] = None,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor profile not found.")
    q = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.vendor_id == vp.id)
    )
    if status and status != "All":
        q = q.filter(Booking.status == status)
    rows = q.order_by(Booking.created_at.desc()).all()
    return [_booking_to_out(b, db) for b in rows]


@router.get("/export/csv")
def export_bookings_csv(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Booking).options(joinedload(Booking.customer), joinedload(Booking.vendor))
    if current_user.role == "customer":
        q = q.filter(Booking.customer_id == current_user.id)
    elif current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp:
            raise HTTPException(status_code=404, detail="Vendor profile not found.")
        q = q.filter(Booking.vendor_id == vp.id)

    rows = q.order_by(Booking.created_at.desc()).all()
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Booking Code", "Customer", "Vendor", "Event Type", "Event Date", "Location", "Guests", "Budget", "Total Amount", "Status", "Payment Simulation"])
    for b in rows:
        writer.writerow([
            b.booking_code,
            b.customer.full_name if b.customer else "",
            b.vendor.business_name if b.vendor else "",
            b.event_type,
            b.event_date.isoformat(),
            b.event_location,
            b.guest_count,
            b.budget,
            b.total_amount,
            b.status,
            b.payment_simulation_status,
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=eventsphere_bookings.csv"},
    )


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking_detail(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and b.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or b.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")
    return _booking_to_out(b, db)


@router.patch("/{booking_id}/status", response_model=BookingOut)
def update_booking_status(
    booking_id: int,
    payload: BookingStatusUpdate,
    current_user: User = Depends(require_role("vendor", "admin")),
    db: Session = Depends(get_db),
):
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")

    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or b.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="You can only manage your own bookings.")

    target = payload.status
    allowed = VALID_BOOKING_TRANSITIONS.get(b.status, set())
    if target not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot transition booking from '{b.status}' to '{target}'.",
        )

    if target == "Rejected" and not (payload.rejection_reason or payload.note):
        raise HTTPException(status_code=400, detail="Please provide a rejection reason.")

    if target == "Confirmed":
        check_vendor_date_available(db, b.vendor_id, b.event_date, exclude_booking_id=b.id)
        lock_vendor_date(db, b.vendor_id, b.event_date, b)

    if target == "Rejected":
        b.rejection_reason = payload.rejection_reason or payload.note

    history = list(b.status_history or [])
    history.append({
        "status": target,
        "actor_role": current_user.role,
        "note": payload.note or payload.rejection_reason or f"Status updated to {target}",
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    })
    b.status = target
    b.status_history = history

    notify_user(
        db,
        b.customer_id,
        f"Booking {target}",
        f"{b.vendor.business_name if b.vendor else 'Vendor'} updated booking {b.booking_code} to {target}.",
        notif_type="booking",
        link_url="/bookings",
    )

    db.commit()
    db.refresh(b)
    return _booking_to_out(b, db)


@router.patch("/{booking_id}/reschedule", response_model=BookingOut)
def reschedule_booking(
    booking_id: int,
    payload: BookingRescheduleRequest,
    current_user: User = Depends(require_role("customer", "admin")),
    db: Session = Depends(get_db),
):
    """Move an active booking to a new future date after verifying studio availability."""
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and b.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if b.status in ("Completed", "Cancelled", "Rejected"):
        raise HTTPException(status_code=400, detail=f"Booking is {b.status.lower()} and cannot be rescheduled.")
    if payload.new_event_date < date.today():
        raise HTTPException(status_code=400, detail="New event date cannot be in the past.")
    if payload.new_event_date == b.event_date:
        raise HTTPException(status_code=400, detail="Please choose a different date from the current event date.")

    check_vendor_date_available(db, b.vendor_id, payload.new_event_date, exclude_booking_id=b.id)
    old_date = b.event_date
    b.event_date = payload.new_event_date

    # Move any existing Availability lock for Confirmed / In Progress bookings.
    locked = db.query(Availability).filter(Availability.booking_id == b.id).first()
    if locked:
        db.delete(locked)
        db.flush()
        lock_vendor_date(db, b.vendor_id, payload.new_event_date, b)

    note = f"Rescheduled from {old_date.isoformat()} to {payload.new_event_date.isoformat()}"
    if payload.reason and payload.reason.strip():
        note = f"{note}: {payload.reason.strip()}"

    history = list(b.status_history or [])
    history.append({
        "status": b.status,
        "actor_role": current_user.role,
        "note": note,
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    })
    b.status_history = history

    if b.vendor:
        notify_user(
            db,
            b.vendor.user_id,
            "Booking Rescheduled",
            f"{b.booking_code} was rescheduled from {old_date.isoformat()} to {payload.new_event_date.isoformat()}.",
            notif_type="booking",
            link_url="/vendor/bookings",
        )

    db.commit()
    db.refresh(b)
    return _booking_to_out(b, db)


@router.post("/{booking_id}/cancel", response_model=BookingOut)
def cancel_booking(
    booking_id: int,
    payload: BookingCancelRequest,
    current_user: User = Depends(require_role("customer", "admin")),
    db: Session = Depends(get_db),
):
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and b.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if b.status in ("Completed", "Cancelled", "Rejected"):
        raise HTTPException(status_code=400, detail=f"Booking already {b.status.lower()} and cannot be cancelled.")

    cutoff_setting = db.query(PlatformSetting).filter(PlatformSetting.key == "cancellation_notice_days").first()
    cutoff_days = int(cutoff_setting.value) if cutoff_setting and cutoff_setting.value.isdigit() else 7
    days_until = (b.event_date - date.today()).days

    if b.status in ("Confirmed", "In Progress") and days_until < 1 and current_user.role != "admin":
        raise HTTPException(
            status_code=400,
            detail="Same-day or past confirmed events cannot be self-cancelled. Contact support.",
        )

    notice_note = (
        f"Cancelled ({'within free notice window' if days_until >= cutoff_days else f'less than {cutoff_days} days notice'}): {payload.reason}"
    )

    # Release locked date if any
    locked = db.query(Availability).filter(Availability.booking_id == b.id).first()
    if locked:
        db.delete(locked)

    history = list(b.status_history or [])
    history.append({
        "status": "Cancelled",
        "actor_role": current_user.role,
        "note": notice_note,
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    })
    b.status = "Cancelled"
    b.cancellation_reason = payload.reason
    b.status_history = history

    if b.vendor:
        notify_user(
            db,
            b.vendor.user_id,
            "Booking Cancelled",
            f"Booking {b.booking_code} for {b.event_date.isoformat()} was cancelled by {b.customer.full_name if b.customer else 'customer'}.",
            notif_type="booking",
            link_url="/vendor/bookings",
        )

    db.commit()
    db.refresh(b)
    return _booking_to_out(b, db)


@router.post("/{booking_id}/simulate-payment", response_model=BookingOut)
def simulate_booking_payment(
    booking_id: int,
    payload: BookingPaymentSimRequest,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id, Booking.customer_id == current_user.id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if b.status not in ("Confirmed", "In Progress", "Completed"):
        raise HTTPException(status_code=400, detail="Demo payment simulation is available once a booking is Confirmed.")

    b.payment_simulation_status = payload.payment_type
    history = list(b.status_history or [])
    history.append({
        "status": b.status,
        "actor_role": "customer",
        "note": f"Local demo simulation recorded: {payload.payment_type.replace('_', ' ')} (no real funds transferred)",
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    })
    b.status_history = history

    if b.vendor:
        notify_user(
            db,
            b.vendor.user_id,
            "Demo Payment Simulated",
            f"Customer marked {b.booking_code} as {payload.payment_type.replace('_', ' ')} (demo simulation).",
            notif_type="booking",
            link_url="/vendor/bookings",
        )

    db.commit()
    db.refresh(b)
    return _booking_to_out(b, db)


@router.get("/{booking_id}/pdf")
def export_booking_pdf(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and b.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or b.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")

    pdf_bytes = generate_booking_pdf(b)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={b.booking_code}.pdf"},
    )


@router.get("/{booking_id}/ics")
def export_booking_ics(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and b.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or b.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")

    ics_content = generate_booking_ics(b)
    return Response(
        content=ics_content,
        media_type="text/calendar; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename={b.booking_code}.ics"},
    )


@router.post("/{booking_id}/notes", response_model=BookingOut)
def add_booking_coordination_note(
    booking_id: int,
    payload: BookingNoteIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Append an internal/timeline coordination note to a booking's status_history."""
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and b.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or b.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")

    clean_note = payload.note.strip()
    history = list(b.status_history or [])
    history.append({
        "status": b.status,
        "actor_role": current_user.role,
        "note": clean_note,
        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    })
    b.status_history = history

    if current_user.role == "vendor" and b.customer_id:
        notify_user(
            db,
            b.customer_id,
            f"Studio Note on {b.booking_code}",
            clean_note[:120],
            notif_type="booking",
            link_url="/bookings",
        )
    elif current_user.role == "customer" and b.vendor:
        notify_user(
            db,
            b.vendor.user_id,
            f"Client Note on {b.booking_code}",
            clean_note[:120],
            notif_type="booking",
            link_url="/vendor/bookings",
        )

    db.commit()
    db.refresh(b)
    return _booking_to_out(b, db)


def _get_authorized_booking(db: Session, booking_id: int, current_user: User) -> Booking:
    b = (
        db.query(Booking)
        .options(joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items))
        .filter(Booking.id == booking_id)
        .first()
    )
    if not b:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if current_user.role == "customer" and b.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or b.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")
    return b


@router.get("/{booking_id}/invoice-data")
def get_booking_invoice_data(
    booking_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return structured itemized invoice breakdown JSON for receipts and accounting views."""
    b = _get_authorized_booking(db, booking_id, current_user)
    items = [
        {
            "title": it.title,
            "quantity": it.quantity,
            "unit_price": round(float(it.unit_price), 2),
            "total_price": round(float(it.total_price), 2),
        }
        for it in (b.items or [])
    ]
    total_amt = round(float(b.total_amount or 0.0), 2)
    if not items:
        label = b.package.name if b.package else f"{b.event_type} Services"
        items = [{"title": label, "quantity": 1, "unit_price": total_amt, "total_price": total_amt}]
        subtotal = total_amt
    else:
        subtotal = round(sum(row["total_price"] for row in items), 2)

    tax_amt = round(max(0.0, total_amt - subtotal), 2)
    deposit_30 = round(total_amt * 0.30, 2)
    balance_due = round(total_amt - deposit_30, 2)
    if b.payment_simulation_status == "paid_simulated":
        deposit_paid = total_amt
        remaining = 0.0
    elif b.payment_simulation_status == "deposit_simulated":
        deposit_paid = deposit_30
        remaining = balance_due
    else:
        deposit_paid = 0.0
        remaining = total_amt

    return {
        "invoice_number": f"INV-{b.booking_code}",
        "booking_id": b.id,
        "booking_code": b.booking_code,
        "status": b.status,
        "event_type": b.event_type,
        "event_date": b.event_date.isoformat(),
        "event_location": b.event_location,
        "guest_count": b.guest_count,
        "package_name": b.package.name if b.package else None,
        "customer": {
            "id": b.customer_id,
            "name": b.customer.full_name if b.customer else "",
            "email": b.customer.email if b.customer else "",
            "phone": b.customer.phone if b.customer else None,
        },
        "vendor": {
            "id": b.vendor_id,
            "business_name": b.vendor.business_name if b.vendor else "",
            "city": b.vendor.city if b.vendor else "",
        },
        "line_items": items,
        "subtotal": subtotal,
        "tax_difference": tax_amt,
        "total_amount": total_amt,
        "recommended_deposit_30_pct": deposit_30,
        "simulated_amount_paid": deposit_paid,
        "simulated_balance_due": remaining,
        "payment_simulation_status": b.payment_simulation_status,
    }
