import csv
from datetime import date
from io import StringIO
import re
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import require_role
from app.models.models import (
    AdminAction,
    Booking,
    PlatformSetting,
    Report,
    Review,
    User,
    VendorCategory,
    VendorProfile,
)
from app.routers.bookings import _booking_to_out
from app.routers.interactions import _recompute_vendor_rating
from app.routers.vendors import _vendor_to_card
from app.schemas.schemas import (
    CategoryCreate,
    CategoryOut,
    CategoryUpdate,
    PlatformSettingsUpdate,
    ReportOut,
    ReportResolve,
    UserSummary,
    UserSuspendIn,
    VendorApprovalIn,
)
from app.services.notifications import notify_user
from app.services.sample_assets import ensure_sample_asset

router = APIRouter(prefix="/api/admin", tags=["Admin"])


def _log_admin_action(db: Session, admin_id: int, target_type: str, target_id: int, action: str, details: str = ""):
    db.add(
        AdminAction(
            admin_id=admin_id,
            target_type=target_type,
            target_id=target_id,
            action=action,
            details=details,
        )
    )


@router.get("/dashboard")
def get_admin_dashboard(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    total_users = db.query(User).count()
    total_customers = db.query(User).filter(User.role == "customer").count()
    active_vendors = db.query(VendorProfile).filter(VendorProfile.approval_status == "approved").count()
    pending_vendors = db.query(VendorProfile).filter(VendorProfile.approval_status == "pending").count()

    bookings = db.query(Booking).all()
    total_bookings = len(bookings)
    confirmed_or_done = sum(1 for b in bookings if b.status in ("Confirmed", "In Progress", "Completed"))
    conversion_rate = round((confirmed_or_done / total_bookings) * 100, 1) if total_bookings > 0 else 0.0
    platform_revenue_sim = sum(
        float(b.total_amount or 0)
        for b in bookings
        if b.status in ("Confirmed", "In Progress", "Completed")
    )
    comm_setting = db.query(PlatformSetting).filter(PlatformSetting.key == "platform_commission_sim").first()
    try:
        commission_rate = float(comm_setting.value) if comm_setting else 8.5
    except ValueError:
        commission_rate = 8.5
    simulated_commission_revenue = round(platform_revenue_sim * (commission_rate / 100.0), 2)

    status_counts = {}
    for b in bookings:
        status_counts[b.status] = status_counts.get(b.status, 0) + 1
    booking_status_breakdown = [
        {"status": st, "count": cnt}
        for st, cnt in sorted(status_counts.items(), key=lambda x: x[1], reverse=True)
    ]

    # Popular categories from approved vendors & bookings
    categories = db.query(VendorCategory).order_by(VendorCategory.display_order.asc()).all()
    popular_categories = []
    for c in categories:
        v_count = (
            db.query(VendorProfile)
            .filter(VendorProfile.approval_status == "approved", VendorProfile.categories.any(VendorCategory.id == c.id))
            .count()
        )
        popular_categories.append({"name": c.name, "vendors": v_count})
    popular_categories.sort(key=lambda x: x["vendors"], reverse=True)

    # Booking trends by month
    trends = {}
    for b in bookings:
        key = b.event_date.strftime("%Y-%m")
        trends.setdefault(key, {"month": key, "bookings": 0, "revenue": 0.0})
        trends[key]["bookings"] += 1
        if b.status in ("Confirmed", "In Progress", "Completed"):
            trends[key]["revenue"] += float(b.total_amount or 0)
    booking_trends = [trends[k] for k in sorted(trends.keys())]

    recent_users = db.query(User).order_by(User.created_at.desc()).limit(8).all()
    open_reports = db.query(Report).filter(Report.status == "open").count()

    return {
        "stats": {
            "total_users": total_users,
            "total_customers": total_customers,
            "active_vendors": active_vendors,
            "pending_vendor_approvals": pending_vendors,
            "total_bookings": total_bookings,
            "booking_conversion_rate": conversion_rate,
            "platform_revenue_simulation": platform_revenue_sim,
            "commission_rate_pct": commission_rate,
            "simulated_commission_revenue": simulated_commission_revenue,
            "open_reports": open_reports,
        },
        "popular_categories": popular_categories[:8],
        "booking_trends": booking_trends,
        "booking_status_breakdown": booking_status_breakdown,
        "recent_registrations": [UserSummary.model_validate(u) for u in recent_users],
    }


@router.get("/vendors")
def admin_list_vendors(
    q: Optional[str] = None,
    status: Optional[str] = None,
    verified_only: bool = False,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=15, ge=1, le=100),
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(VendorProfile).options(joinedload(VendorProfile.categories), joinedload(VendorProfile.user))
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            (VendorProfile.business_name.ilike(term)) | (VendorProfile.city.ilike(term))
        )
    if status and status != "all":
        query = query.filter(VendorProfile.approval_status == status)
    if verified_only:
        query = query.filter(VendorProfile.is_verified == True)

    total = query.count()
    items = query.order_by(VendorProfile.created_at.desc()).offset((page - 1) * limit).limit(limit).all()

    all_statuses = db.query(VendorProfile.approval_status).all()
    status_counts = {"all": len(all_statuses), "pending": 0, "approved": 0, "rejected": 0, "suspended": 0}
    for (st,) in all_statuses:
        status_counts[st] = status_counts.get(st, 0) + 1

    return {
        "items": [_vendor_to_card(v) for v in items],
        "total": total,
        "page": page,
        "total_pages": max(1, (total + limit - 1) // limit),
        "status_counts": status_counts,
    }


@router.patch("/vendors/{vendor_id}/approval")
def admin_update_vendor_approval(
    vendor_id: int,
    payload: VendorApprovalIn,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.id == vendor_id).first()
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor not found.")

    vp.approval_status = payload.approval_status
    vp.rejection_reason = payload.reason if payload.approval_status in ("rejected", "suspended") else None
    if payload.is_verified is not None:
        vp.is_verified = payload.is_verified
    elif payload.approval_status == "approved":
        vp.is_verified = True
    if payload.is_featured is not None:
        vp.is_featured = payload.is_featured

    if vp.user:
        vp.user.is_suspended = payload.approval_status == "suspended"
        vp.user.suspension_reason = payload.reason if payload.approval_status == "suspended" else None

    _log_admin_action(db, current_user.id, "vendor", vp.id, f"status_{payload.approval_status}", payload.reason or "")
    notify_user(
        db,
        vp.user_id,
        f"Studio Status: {payload.approval_status.title()}",
        f"Administrator updated your vendor studio status to '{payload.approval_status}'."
        + (f" Note: {payload.reason}" if payload.reason else ""),
        notif_type="admin",
        link_url="/vendor/dashboard",
    )
    db.commit()
    return {"message": f"Vendor status updated to {payload.approval_status}."}


@router.get("/customers")
def admin_list_customers(
    q: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=15, ge=1, le=100),
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(User).filter(User.role == "customer")
    if q:
        term = f"%{q.strip()}%"
        query = query.filter((User.full_name.ilike(term)) | (User.email.ilike(term)))
    if status == "suspended":
        query = query.filter(User.is_suspended == True)
    elif status == "active":
        query = query.filter(User.is_suspended == False)

    total = query.count()
    items = query.order_by(User.created_at.desc()).offset((page - 1) * limit).limit(limit).all()
    return {
        "items": [UserSummary.model_validate(u) for u in items],
        "total": total,
        "page": page,
        "total_pages": max(1, (total + limit - 1) // limit),
    }


@router.get("/customers/export/csv")
def admin_export_customers_csv(
    q: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    """Export filtered customer directory to CSV."""
    query = db.query(User).filter(User.role == "customer")
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter((User.full_name.ilike(term)) | (User.email.ilike(term)))
    if status == "suspended":
        query = query.filter(User.is_suspended == True)
    elif status == "active":
        query = query.filter(User.is_suspended == False)

    rows = query.order_by(User.created_at.desc()).all()
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["User ID", "Full Name", "Email", "Phone", "Account Status", "Suspension Reason", "Joined At"])
    for u in rows:
        writer.writerow([
            u.id,
            u.full_name,
            u.email,
            u.phone or "",
            "Suspended" if u.is_suspended else "Active",
            u.suspension_reason or "",
            u.created_at.strftime("%Y-%m-%d %H:%M UTC") if u.created_at else "",
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=eventsphere_customers.csv"},
    )


@router.patch("/users/{user_id}/suspend")
def admin_suspend_user(
    user_id: int,
    payload: UserSuspendIn,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found.")
    if u.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot suspend your own admin account.")

    u.is_suspended = payload.is_suspended
    u.suspension_reason = payload.reason if payload.is_suspended else None
    if u.role == "vendor" and u.vendor_profile:
        u.vendor_profile.approval_status = "suspended" if payload.is_suspended else "approved"

    _log_admin_action(
        db,
        current_user.id,
        "user",
        u.id,
        "suspend" if payload.is_suspended else "reactivate",
        payload.reason or "",
    )
    db.commit()
    return {"message": f"Account {'suspended' if payload.is_suspended else 'reactivated'}."}


@router.post("/categories", response_model=CategoryOut, status_code=201)
def admin_create_category(
    payload: CategoryCreate,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    slug = payload.slug or re.sub(r"[^a-z0-9]+", "-", payload.name.lower()).strip("-")
    if db.query(VendorCategory).filter((VendorCategory.name == payload.name) | (VendorCategory.slug == slug)).first():
        raise HTTPException(status_code=400, detail="Category name or slug already exists.")
    cover = ensure_sample_asset(f"cat_{slug}.svg", payload.name, "EventSphere Category", motif_idx=1)
    cat = VendorCategory(
        name=payload.name.strip(),
        slug=slug,
        description=payload.description,
        icon_name=payload.icon_name,
        cover_image_url=cover,
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.flush()
    _log_admin_action(db, current_user.id, "category", cat.id, "create", cat.name)
    db.commit()
    db.refresh(cat)
    return CategoryOut.model_validate(cat)


@router.put("/categories/{category_id}", response_model=CategoryOut)
def admin_update_category(
    category_id: int,
    payload: CategoryUpdate,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    cat = db.query(VendorCategory).filter(VendorCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(cat, k, v)
    _log_admin_action(db, current_user.id, "category", cat.id, "update", cat.name)
    db.commit()
    db.refresh(cat)
    return CategoryOut.model_validate(cat)


@router.delete("/categories/{category_id}")
def admin_delete_category(
    category_id: int,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    cat = db.query(VendorCategory).filter(VendorCategory.id == category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")
    db.delete(cat)
    _log_admin_action(db, current_user.id, "category", category_id, "delete", cat.name)
    db.commit()
    return {"message": "Category deleted."}


@router.get("/bookings")
def admin_list_bookings(
    status: Optional[str] = None,
    q: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Booking).options(
        joinedload(Booking.customer), joinedload(Booking.vendor), joinedload(Booking.package), joinedload(Booking.items)
    )
    if status and status != "All":
        query = query.filter(Booking.status == status)
    if date_from:
        query = query.filter(Booking.event_date >= date_from)
    if date_to:
        query = query.filter(Booking.event_date <= date_to)
    if q:
        term = f"%{q.strip()}%"
        query = query.filter((Booking.booking_code.ilike(term)) | (Booking.event_type.ilike(term)) | (Booking.event_location.ilike(term)))

    total = query.count()
    items = query.order_by(Booking.created_at.desc()).offset((page - 1) * limit).limit(limit).all()

    all_rows = db.query(Booking.status).all()
    status_counts = {"All": len(all_rows)}
    for (st,) in all_rows:
        status_counts[st] = status_counts.get(st, 0) + 1

    return {
        "items": [_booking_to_out(b, db) for b in items],
        "total": total,
        "page": page,
        "total_pages": max(1, (total + limit - 1) // limit),
        "status_counts": status_counts,
    }


@router.get("/reports")
def admin_list_reports(
    status: Optional[str] = None,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    q = db.query(Report).options(joinedload(Report.reporter))
    if status and status != "all":
        q = q.filter(Report.status == status)
    reports = q.order_by(Report.created_at.desc()).all()
    out = []
    for r in reports:
        ro = ReportOut.model_validate(r)
        ro.reporter_name = r.reporter.full_name if r.reporter else "User"
        out.append(ro)

    reviews = (
        db.query(Review)
        .options(joinedload(Review.customer), joinedload(Review.vendor))
        .order_by(Review.created_at.desc())
        .limit(50)
        .all()
    )
    review_list = [
        {
            "id": rev.id,
            "vendor_id": rev.vendor_id,
            "vendor_name": rev.vendor.business_name if rev.vendor else "",
            "customer_name": rev.customer.full_name if rev.customer else "",
            "rating": rev.rating,
            "title": rev.title,
            "comment": rev.comment,
            "is_hidden": rev.is_hidden,
            "is_reported": rev.is_reported,
            "created_at": rev.created_at,
        }
        for rev in reviews
    ]
    actions = (
        db.query(AdminAction)
        .options(joinedload(AdminAction.admin))
        .order_by(AdminAction.created_at.desc())
        .limit(30)
        .all()
    )
    return {
        "reports": out,
        "reviews": review_list,
        "audit_log": [
            {
                "id": a.id,
                "admin_name": a.admin.full_name if a.admin else "System",
                "target_type": a.target_type,
                "target_id": a.target_id,
                "action": a.action,
                "details": a.details,
                "created_at": a.created_at,
            }
            for a in actions
        ],
    }


@router.get("/audit-log")
def admin_audit_log(
    q: Optional[str] = None,
    target_type: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=15, ge=1, le=100),
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    """Search and paginate persisted administrative audit log actions."""
    query = db.query(AdminAction).options(joinedload(AdminAction.admin))
    if target_type and target_type != "all":
        query = query.filter(AdminAction.target_type == target_type)
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            (AdminAction.action.ilike(term))
            | (AdminAction.details.ilike(term))
            | (AdminAction.target_type.ilike(term))
        )

    total = query.count()
    rows = (
        query.order_by(AdminAction.created_at.desc())
        .offset((page - 1) * limit)
        .limit(limit)
        .all()
    )
    return {
        "items": [
            {
                "id": a.id,
                "admin_name": a.admin.full_name if a.admin else "System",
                "target_type": a.target_type,
                "target_id": a.target_id,
                "action": a.action,
                "details": a.details,
                "created_at": a.created_at,
            }
            for a in rows
        ],
        "total": total,
        "page": page,
        "total_pages": max(1, (total + limit - 1) // limit),
    }


@router.patch("/reports/{report_id}")
def admin_resolve_report(
    report_id: int,
    payload: ReportResolve,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    rep = db.query(Report).filter(Report.id == report_id).first()
    if not rep:
        raise HTTPException(status_code=404, detail="Report not found.")
    rep.status = payload.status
    rep.admin_notes = payload.admin_notes
    rep.resolved_by = current_user.id

    if payload.hide_target_review and rep.target_type == "review":
        rev = db.query(Review).filter(Review.id == rep.target_id).first()
        if rev:
            rev.is_hidden = True
            _recompute_vendor_rating(db, rev.vendor_id)

    _log_admin_action(db, current_user.id, "report", rep.id, f"resolve_{payload.status}", payload.admin_notes or "")
    db.commit()
    return {"message": "Report updated."}


@router.patch("/reviews/{review_id}/toggle-visibility")
def admin_toggle_review_visibility(
    review_id: int,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    rev = db.query(Review).filter(Review.id == review_id).first()
    if not rev:
        raise HTTPException(status_code=404, detail="Review not found.")
    rev.is_hidden = not rev.is_hidden
    _recompute_vendor_rating(db, rev.vendor_id)
    _log_admin_action(db, current_user.id, "review", rev.id, "hide" if rev.is_hidden else "unhide", "")
    db.commit()
    return {"is_hidden": rev.is_hidden}


@router.get("/settings")
def get_platform_settings(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(PlatformSetting).order_by(PlatformSetting.key.asc()).all()
    return [{"key": r.key, "value": r.value, "description": r.description} for r in rows]


@router.put("/settings")
def update_platform_settings(
    payload: PlatformSettingsUpdate,
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    for key, val in payload.settings.items():
        row = db.query(PlatformSetting).filter(PlatformSetting.key == key).first()
        if row:
            row.value = str(val)
        else:
            db.add(PlatformSetting(key=key, value=str(val)))
    _log_admin_action(db, current_user.id, "settings", 0, "update_settings", ", ".join(payload.settings.keys()))
    db.commit()
    return {"message": "Platform settings saved."}


@router.get("/export/vendors-csv")
def export_vendors_csv(
    current_user: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    rows = db.query(VendorProfile).options(joinedload(VendorProfile.user)).order_by(VendorProfile.id.asc()).all()
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["ID", "Business Name", "Owner", "Email", "City", "Experience", "Starting Price", "Rating", "Reviews", "Status", "Verified"])
    for v in rows:
        writer.writerow([
            v.id,
            v.business_name,
            v.user.full_name if v.user else "",
            v.user.email if v.user else "",
            v.city,
            v.years_experience,
            v.starting_price,
            v.average_rating,
            v.review_count,
            v.approval_status,
            v.is_verified,
        ])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=eventsphere_vendors.csv"},
    )
