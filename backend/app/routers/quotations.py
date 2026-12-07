from datetime import date, datetime, timezone
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.models import (
    Booking,
    BookingItem,
    Quotation,
    QuotationItem,
    User,
    VendorProfile,
)
from app.routers.bookings import check_vendor_date_available, lock_vendor_date
from app.schemas.schemas import (
    QuotationCreateByVendor,
    QuotationCustomerResponse,
    QuotationExtendIn,
    QuotationItemOut,
    QuotationOut,
    QuotationRequestFromCustomer,
)
from app.services.notifications import notify_user
from app.services.pdf_export import generate_quotation_pdf

router = APIRouter(prefix="/api/quotations", tags=["Quotations"])


def _quotation_to_out(q: Quotation) -> QuotationOut:
    # Auto-mark expired on read if Sent and past expiry
    if q.status == "Sent" and q.expiry_date and q.expiry_date < date.today():
        q.status = "Expired"
    return QuotationOut(
        id=q.id,
        quotation_code=q.quotation_code,
        booking_id=q.booking_id,
        customer_id=q.customer_id,
        customer_name=q.customer.full_name if q.customer else "",
        vendor_id=q.vendor_id,
        vendor_name=q.vendor.business_name if q.vendor else "",
        vendor_city=q.vendor.city if q.vendor else "",
        title=q.title,
        event_type=q.event_type,
        event_date=q.event_date,
        event_location=q.event_location,
        guest_count=q.guest_count,
        notes=q.notes,
        subtotal=q.subtotal,
        discount_amount=q.discount_amount,
        tax_rate=q.tax_rate,
        tax_amount=q.tax_amount,
        total_amount=q.total_amount,
        expiry_date=q.expiry_date,
        status=q.status,
        customer_response_note=q.customer_response_note,
        is_sample_data=q.is_sample_data,
        items=[QuotationItemOut.model_validate(it) for it in q.items],
        created_at=q.created_at,
        updated_at=q.updated_at,
    )


def _compute_totals(items: list, discount_amount: float, tax_rate: float):
    subtotal = sum(
        float(it.quantity) * float(it.unit_price)
        for it in items
        if (it.item_type == "service" or it.is_selected)
    )
    taxable = max(0.0, subtotal - float(discount_amount or 0.0))
    tax_amount = round(taxable * (float(tax_rate or 0.0) / 100.0), 2)
    total_amount = round(taxable + tax_amount, 2)
    return round(subtotal, 2), tax_amount, total_amount


@router.post("/request", status_code=201)
def request_custom_quotation(
    payload: QuotationRequestFromCustomer,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.id == payload.vendor_id).first()
    if not vp or vp.approval_status != "approved":
        raise HTTPException(status_code=404, detail="Approved vendor not found.")

    if payload.event_date:
        if payload.event_date < date.today():
            raise HTTPException(status_code=400, detail="Event date cannot be in the past.")
        check_vendor_date_available(db, vp.id, payload.event_date)

    booking = None
    if payload.booking_id:
        booking = (
            db.query(Booking)
            .filter(Booking.id == payload.booking_id, Booking.customer_id == current_user.id)
            .first()
        )
    if not booking:
        code = f"ES-{datetime.now().year}-{uuid.uuid4().hex[:5].upper()}"
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
        booking = Booking(
            booking_code=code,
            customer_id=current_user.id,
            vendor_id=vp.id,
            event_type=payload.event_type,
            event_date=payload.event_date or (date.today()),
            event_location=payload.event_location or vp.city,
            guest_count=payload.guest_count or 100,
            required_services=["Custom Quotation Requested"],
            additional_requirements=payload.notes,
            budget=vp.starting_price,
            total_amount=vp.starting_price,
            status="Under Review",
            status_history=[
                {
                    "status": "Under Review",
                    "actor_role": "customer",
                    "note": f"Requested custom quotation: {payload.notes[:120]}",
                    "timestamp": now_iso,
                }
            ],
            is_sample_data=False,
        )
        db.add(booking)
        db.flush()

    notify_user(
        db,
        vp.user_id,
        "Custom Quotation Requested",
        f"{current_user.full_name} requested a tailored quotation for {payload.event_type} ({booking.booking_code}).",
        notif_type="quotation",
        link_url="/vendor/quotations",
    )
    db.commit()
    return {
        "message": "Quotation request sent to vendor.",
        "booking_id": booking.id,
        "booking_code": booking.booking_code,
    }


@router.post("", response_model=QuotationOut, status_code=201)
def create_quotation(
    payload: QuotationCreateByVendor,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor profile not found.")

    customer = db.query(User).filter(User.id == payload.customer_id, User.role == "customer").first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found.")

    booking = None
    if payload.booking_id:
        booking = (
            db.query(Booking)
            .filter(Booking.id == payload.booking_id, Booking.vendor_id == vp.id)
            .first()
        )
        if not booking:
            raise HTTPException(status_code=404, detail="Linked booking not found for your studio.")

    subtotal, tax_amount, total_amount = _compute_totals(payload.items, payload.discount_amount, payload.tax_rate)
    q_code = f"QT-{datetime.now().year}-{uuid.uuid4().hex[:5].upper()}"

    q = Quotation(
        quotation_code=q_code,
        booking_id=booking.id if booking else None,
        customer_id=customer.id,
        vendor_id=vp.id,
        title=payload.title.strip(),
        event_type=payload.event_type.strip(),
        event_date=payload.event_date or (booking.event_date if booking else None),
        event_location=payload.event_location or (booking.event_location if booking else vp.city),
        guest_count=payload.guest_count or (booking.guest_count if booking else 100),
        notes=payload.notes,
        subtotal=subtotal,
        discount_amount=payload.discount_amount,
        tax_rate=payload.tax_rate,
        tax_amount=tax_amount,
        total_amount=total_amount,
        expiry_date=payload.expiry_date,
        status=payload.status,
        is_sample_data=False,
    )
    db.add(q)
    db.flush()

    for it in payload.items:
        line_total = round(it.quantity * it.unit_price, 2)
        db.add(
            QuotationItem(
                quotation_id=q.id,
                item_name=it.item_name.strip(),
                description=it.description,
                item_type=it.item_type,
                quantity=it.quantity,
                unit_price=it.unit_price,
                total_price=line_total,
                is_selected=True if it.item_type == "service" else it.is_selected,
            )
        )

    if booking and payload.status == "Sent":
        if booking.status in ("Requested", "Under Review"):
            booking.status = "Quotation Sent"
            history = list(booking.status_history or [])
            history.append({
                "status": "Quotation Sent",
                "actor_role": "vendor",
                "note": f"Quotation {q_code} sent (₹{total_amount:,.0f})",
                "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            })
            booking.status_history = history
        booking.quoted_amount = total_amount
        booking.total_amount = total_amount

    if payload.status == "Sent":
        notify_user(
            db,
            customer.id,
            "Quotation Proposal Ready",
            f"{vp.business_name} sent quotation {q_code} for {q.title} (Total: {total_amount:,.0f}).",
            notif_type="quotation",
            link_url="/quotations",
        )

    db.commit()
    q = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.id == q.id)
        .first()
    )
    return _quotation_to_out(q)


@router.get("/my", response_model=List[QuotationOut])
def get_customer_quotations(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.customer_id == current_user.id, Quotation.status != "Draft")
        .order_by(Quotation.created_at.desc())
        .all()
    )
    out = [_quotation_to_out(q) for q in rows]
    db.commit()
    return out


@router.get("/vendor", response_model=List[QuotationOut])
def get_vendor_quotations(
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor profile not found.")
    rows = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.vendor_id == vp.id)
        .order_by(Quotation.created_at.desc())
        .all()
    )
    out = [_quotation_to_out(q) for q in rows]
    db.commit()
    return out


@router.post("/{quotation_id}/send", response_model=QuotationOut)
def send_draft_quotation(
    quotation_id: int,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
    q = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.id == quotation_id, Quotation.vendor_id == (vp.id if vp else -1))
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found.")
    if q.status != "Draft":
        raise HTTPException(status_code=400, detail="Only draft quotations can be sent.")
    q.status = "Sent"
    notify_user(
        db,
        q.customer_id,
        "Quotation Proposal Ready",
        f"{vp.business_name} sent quotation {q.quotation_code} for {q.title}.",
        notif_type="quotation",
        link_url="/quotations",
    )
    db.commit()
    db.refresh(q)
    return _quotation_to_out(q)


@router.get("/{quotation_id}/pdf")
def export_quotation_pdf(
    quotation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.id == quotation_id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found.")

    if current_user.role == "customer" and q.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or q.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")

    pdf_bytes = generate_quotation_pdf(q)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={q.quotation_code}.pdf"},
    )


@router.patch("/{quotation_id}/extend", response_model=QuotationOut)
def extend_quotation_expiry(
    quotation_id: int,
    payload: QuotationExtendIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    """Extend a quotation's expiry_date (and reactivate Expired proposals back to Sent)."""
    vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor profile not found.")

    q = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.id == quotation_id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found.")
    if q.vendor_id != vp.id:
        raise HTTPException(status_code=403, detail="You can only extend quotations issued by your studio.")
    if q.status in ("Accepted", "Declined"):
        raise HTTPException(status_code=400, detail=f"Cannot extend a {q.status.lower()} quotation.")
    if payload.new_expiry_date < date.today():
        raise HTTPException(status_code=400, detail="New expiry date cannot be in the past.")

    q.expiry_date = payload.new_expiry_date
    if q.status == "Expired":
        q.status = "Sent"
    if payload.note and payload.note.strip():
        prefix = f"{q.notes}\n" if q.notes else ""
        q.notes = f"{prefix}Validity extended to {payload.new_expiry_date.isoformat()}: {payload.note.strip()}"

    notify_user(
        db,
        q.customer_id,
        "Quotation Validity Extended",
        f"{vp.business_name} extended quotation {q.quotation_code} through {payload.new_expiry_date.isoformat()}.",
        notif_type="quotation",
        link_url="/quotations",
    )
    db.commit()
    db.refresh(q)
    return _quotation_to_out(q)


@router.post("/{quotation_id}/respond", response_model=QuotationOut)
def respond_to_quotation(
    quotation_id: int,
    payload: QuotationCustomerResponse,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.id == quotation_id, Quotation.customer_id == current_user.id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found.")
    if q.status not in ("Sent",):
        raise HTTPException(status_code=400, detail=f"Quotation is '{q.status}' and cannot be updated.")
    if q.expiry_date and q.expiry_date < date.today():
        q.status = "Expired"
        db.commit()
        raise HTTPException(status_code=400, detail="This quotation has expired.")

    q.customer_response_note = payload.note

    if payload.action == "decline":
        q.status = "Declined"
        if q.vendor:
            notify_user(
                db,
                q.vendor.user_id,
                "Quotation Declined",
                f"{current_user.full_name} declined quotation {q.quotation_code}.",
                notif_type="quotation",
                link_url="/vendor/quotations",
            )
        db.commit()
        db.refresh(q)
        return _quotation_to_out(q)

    # Accept: apply selected optional items
    selected_set = set(payload.selected_optional_item_ids or [])
    for it in q.items:
        if it.item_type == "optional":
            it.is_selected = it.id in selected_set
        else:
            it.is_selected = True

    subtotal, tax_amount, total_amount = _compute_totals(q.items, q.discount_amount, q.tax_rate)
    q.subtotal = subtotal
    q.tax_amount = tax_amount
    q.total_amount = total_amount
    q.status = "Accepted"

    target_date = q.event_date or date.today()
    check_vendor_date_available(db, q.vendor_id, target_date, exclude_booking_id=q.booking_id)

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    if q.booking_id:
        booking = db.query(Booking).filter(Booking.id == q.booking_id).first()
        if booking:
            booking.status = "Confirmed"
            booking.quoted_amount = total_amount
            booking.total_amount = total_amount
            history = list(booking.status_history or [])
            history.append({
                "status": "Confirmed",
                "actor_role": "customer",
                "note": f"Accepted quotation {q.quotation_code}",
                "timestamp": now_iso,
            })
            booking.status_history = history
            lock_vendor_date(db, q.vendor_id, booking.event_date, booking)
    else:
        b_code = f"ES-{datetime.now().year}-{uuid.uuid4().hex[:5].upper()}"
        booking = Booking(
            booking_code=b_code,
            customer_id=current_user.id,
            vendor_id=q.vendor_id,
            event_type=q.event_type,
            event_date=target_date,
            event_location=q.event_location or (q.vendor.city if q.vendor else "TBD"),
            guest_count=q.guest_count or 100,
            required_services=[it.item_name for it in q.items if it.is_selected],
            additional_requirements=q.notes,
            budget=total_amount,
            quoted_amount=total_amount,
            total_amount=total_amount,
            status="Confirmed",
            status_history=[
                {
                    "status": "Confirmed",
                    "actor_role": "customer",
                    "note": f"Confirmed via accepted quotation {q.quotation_code}",
                    "timestamp": now_iso,
                }
            ],
            is_sample_data=False,
        )
        db.add(booking)
        db.flush()
        for it in q.items:
            if it.is_selected:
                db.add(
                    BookingItem(
                        booking_id=booking.id,
                        title=it.item_name,
                        quantity=it.quantity,
                        unit_price=it.unit_price,
                        total_price=it.total_price,
                    )
                )
        q.booking_id = booking.id
        lock_vendor_date(db, q.vendor_id, target_date, booking)

    if q.vendor:
        notify_user(
            db,
            q.vendor.user_id,
            "Quotation Accepted!",
            f"{current_user.full_name} accepted quotation {q.quotation_code} — Booking is now Confirmed!",
            notif_type="quotation",
            link_url="/vendor/bookings",
        )

    db.commit()
    db.refresh(q)
    return _quotation_to_out(q)


@router.get("/{quotation_id}/pdf")
def export_quotation_pdf(
    quotation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Quotation)
        .options(joinedload(Quotation.customer), joinedload(Quotation.vendor), joinedload(Quotation.items))
        .filter(Quotation.id == quotation_id)
        .first()
    )
    if not q:
        raise HTTPException(status_code=404, detail="Quotation not found.")

    if current_user.role == "customer" and q.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or q.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")

    pdf_bytes = generate_quotation_pdf(q)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={q.quotation_code}.pdf"},
    )
