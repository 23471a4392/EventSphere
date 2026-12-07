import csv
from datetime import date, timedelta
from io import BytesIO, StringIO
from pathlib import Path
import re
import uuid
from typing import List, Optional
from PIL import Image
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user_optional, require_role
from app.models.models import (
    Availability,
    Booking,
    CustomerProfile,
    PortfolioImage,
    Review,
    Service,
    ServicePackage,
    User,
    VendorCategory,
    VendorProfile,
)
from app.schemas.schemas import (
    AvailabilityIn,
    AvailabilityOut,
    AvailabilityRangeIn,
    CategoryOut,
    PackageIn,
    PackageOut,
    PortfolioImageOut,
    PortfolioImageUpdateIn,
    ReviewOut,
    ServiceIn,
    ServiceOut,
    VendorCardOut,
    VendorDetailOut,
    VendorProfileUpdate,
)

router = APIRouter(prefix="/api/vendors", tags=["Vendors"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "vendor"


def _vendor_to_card(vp: VendorProfile) -> VendorCardOut:
    return VendorCardOut(
        id=vp.id,
        user_id=vp.user_id,
        business_name=vp.business_name,
        slug=vp.slug,
        tagline=vp.tagline,
        city=vp.city,
        state=vp.state,
        years_experience=vp.years_experience,
        starting_price=vp.starting_price,
        max_capacity=vp.max_capacity,
        approval_status=vp.approval_status,
        is_verified=vp.is_verified,
        is_featured=vp.is_featured,
        average_rating=vp.average_rating,
        review_count=vp.review_count,
        response_time_hours=vp.response_time_hours,
        cover_image_url=vp.cover_image_url,
        is_sample_data=vp.is_sample_data,
        categories=[CategoryOut.model_validate(c) for c in vp.categories],
    )


def _vendor_to_detail(vp: VendorProfile, db: Session) -> VendorDetailOut:
    visible_reviews = (
        db.query(Review)
        .options(joinedload(Review.customer))
        .filter(Review.vendor_id == vp.id, Review.is_hidden == False)
        .order_by(Review.created_at.desc())
        .all()
    )
    reviews_out = []
    for r in visible_reviews:
        ro = ReviewOut.model_validate(r)
        ro.customer_name = r.customer.full_name if r.customer else "Verified Client"
        reviews_out.append(ro)

    avail_rows = (
        db.query(Availability)
        .filter(Availability.vendor_id == vp.id, Availability.date >= date.today() - timedelta(days=7))
        .order_by(Availability.date.asc())
        .all()
    )
    portfolio_rows = (
        db.query(PortfolioImage)
        .filter(PortfolioImage.vendor_id == vp.id)
        .order_by(PortfolioImage.is_cover.desc(), PortfolioImage.display_order.asc(), PortfolioImage.id.asc())
        .all()
    )
    packages_rows = (
        db.query(ServicePackage)
        .filter(ServicePackage.vendor_id == vp.id, ServicePackage.is_active == True)
        .order_by(ServicePackage.price.asc())
        .all()
    )
    services_rows = (
        db.query(Service)
        .filter(Service.vendor_id == vp.id, Service.is_active == True)
        .all()
    )

    card = _vendor_to_card(vp)
    return VendorDetailOut(
        **card.model_dump(),
        description=vp.description,
        address=vp.address,
        website=vp.website,
        instagram=vp.instagram,
        rejection_reason=vp.rejection_reason,
        owner_name=vp.user.full_name if vp.user else "",
        owner_email=vp.user.email if vp.user else "",
        owner_phone=vp.user.phone if vp.user else None,
        services=[ServiceOut.model_validate(s) for s in services_rows],
        packages=[PackageOut.model_validate(p) for p in packages_rows],
        portfolio_images=[PortfolioImageOut.model_validate(pi) for pi in portfolio_rows],
        availability=[AvailabilityOut.model_validate(a) for a in avail_rows],
        reviews=reviews_out,
    )


def _get_my_vendor(user: User, db: Session) -> VendorProfile:
    vp = (
        db.query(VendorProfile)
        .options(joinedload(VendorProfile.categories), joinedload(VendorProfile.user))
        .filter(VendorProfile.user_id == user.id)
        .first()
    )
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor profile not found.")
    return vp


@router.get("")
def explore_vendors(
    q: Optional[str] = None,
    location: Optional[str] = None,
    category: Optional[str] = None,
    min_budget: Optional[float] = Query(default=None, ge=0),
    max_budget: Optional[float] = Query(default=None, ge=0),
    min_rating: Optional[float] = Query(default=None, ge=0, le=5),
    available_date: Optional[date] = None,
    min_experience: Optional[int] = Query(default=None, ge=0),
    verified_only: bool = False,
    featured_only: bool = False,
    sort: str = Query(default="recommended"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    query = (
        db.query(VendorProfile)
        .join(User, VendorProfile.user_id == User.id)
        .options(joinedload(VendorProfile.categories))
        .filter(VendorProfile.approval_status == "approved", User.is_suspended == False)
    )

    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                VendorProfile.business_name.ilike(term),
                VendorProfile.tagline.ilike(term),
                VendorProfile.description.ilike(term),
                VendorProfile.city.ilike(term),
            )
        )

    if location:
        loc_term = f"%{location.strip()}%"
        query = query.filter(or_(VendorProfile.city.ilike(loc_term), VendorProfile.state.ilike(loc_term)))

    if category:
        if category.isdigit():
            query = query.filter(VendorProfile.categories.any(VendorCategory.id == int(category)))
        else:
            query = query.filter(VendorProfile.categories.any(VendorCategory.slug == category))

    if min_budget is not None:
        query = query.filter(VendorProfile.starting_price >= min_budget)
    if max_budget is not None:
        query = query.filter(VendorProfile.starting_price <= max_budget)
    if min_rating is not None:
        query = query.filter(VendorProfile.average_rating >= min_rating)
    if min_experience is not None:
        query = query.filter(VendorProfile.years_experience >= min_experience)
    if verified_only:
        query = query.filter(VendorProfile.is_verified == True)
    if featured_only:
        query = query.filter(VendorProfile.is_featured == True)

    if available_date is not None:
        unavailable_ids = [
            row[0]
            for row in db.query(Availability.vendor_id)
            .filter(Availability.date == available_date, Availability.status.in_(["blocked", "booked"]))
            .all()
        ]
        booked_ids = [
            row[0]
            for row in db.query(Booking.vendor_id)
            .filter(Booking.event_date == available_date, Booking.status.in_(["Confirmed", "In Progress"]))
            .all()
        ]
        exclude = set(unavailable_ids + booked_ids)
        if exclude:
            query = query.filter(~VendorProfile.id.in_(exclude))

    if sort == "highest_rated":
        query = query.order_by(VendorProfile.average_rating.desc(), VendorProfile.review_count.desc())
    elif sort == "lowest_price":
        query = query.order_by(VendorProfile.starting_price.asc())
    elif sort == "highest_price":
        query = query.order_by(VendorProfile.starting_price.desc())
    elif sort == "most_reviewed":
        query = query.order_by(VendorProfile.review_count.desc(), VendorProfile.average_rating.desc())
    else:  # recommended
        query = query.order_by(
            VendorProfile.is_featured.desc(),
            VendorProfile.is_verified.desc(),
            VendorProfile.average_rating.desc(),
            VendorProfile.id.asc(),
        )

    total = query.count()
    items = query.offset((page - 1) * limit).limit(limit).all()

    cities_rows = (
        db.query(VendorProfile.city)
        .filter(VendorProfile.approval_status == "approved")
        .distinct()
        .order_by(VendorProfile.city.asc())
        .all()
    )

    return {
        "items": [_vendor_to_card(v) for v in items],
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": max(1, (total + limit - 1) // limit),
        "available_cities": [r[0] for r in cities_rows if r[0]],
    }


@router.get("/compare", response_model=List[VendorDetailOut])
def compare_vendors(ids: str = Query(..., description="Comma-separated vendor IDs"), db: Session = Depends(get_db)):
    try:
        id_list = [int(x.strip()) for x in ids.split(",") if x.strip()][:4]
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid vendor ID list.")
    if not id_list:
        return []
    vendors = (
        db.query(VendorProfile)
        .options(joinedload(VendorProfile.categories), joinedload(VendorProfile.user))
        .filter(VendorProfile.id.in_(id_list), VendorProfile.approval_status == "approved")
        .all()
    )
    by_id = {v.id: _vendor_to_detail(v, db) for v in vendors}
    return [by_id[vid] for vid in id_list if vid in by_id]


@router.get("/recently-viewed", response_model=List[VendorCardOut])
def get_recently_viewed(
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    if not current_user or current_user.role != "customer":
        return []
    cp = db.query(CustomerProfile).filter(CustomerProfile.user_id == current_user.id).first()
    if not cp or not cp.recently_viewed_vendor_ids:
        return []
    ids = cp.recently_viewed_vendor_ids[:8]
    vendors = (
        db.query(VendorProfile)
        .options(joinedload(VendorProfile.categories))
        .filter(VendorProfile.id.in_(ids), VendorProfile.approval_status == "approved")
        .all()
    )
    by_id = {v.id: _vendor_to_card(v) for v in vendors}
    return [by_id[vid] for vid in ids if vid in by_id]


# ---------- Vendor Workspace ("me") Endpoints ----------
@router.get("/me/dashboard")
def vendor_dashboard(
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    bookings = db.query(Booking).filter(Booking.vendor_id == vp.id).all()

    total_bookings = len(bookings)
    pending_requests = sum(1 for b in bookings if b.status in ("Requested", "Under Review", "Quotation Sent"))
    confirmed_bookings = sum(1 for b in bookings if b.status in ("Confirmed", "In Progress"))
    completed_events = sum(1 for b in bookings if b.status == "Completed")
    revenue = sum(
        (b.total_amount or 0.0)
        for b in bookings
        if b.status in ("Confirmed", "In Progress", "Completed")
    )

    # Monthly trend calculated from bookings
    monthly_map = {}
    for b in bookings:
        if b.status in ("Confirmed", "In Progress", "Completed"):
            key = b.event_date.strftime("%Y-%m")
            monthly_map.setdefault(key, {"month": key, "revenue": 0.0, "bookings": 0})
            monthly_map[key]["revenue"] += float(b.total_amount or 0)
            monthly_map[key]["bookings"] += 1
    monthly_series = [monthly_map[k] for k in sorted(monthly_map.keys())]

    # Package performance breakdown
    packages_by_id = {
        p.id: p.name
        for p in db.query(ServicePackage).filter(ServicePackage.vendor_id == vp.id).all()
    }
    pkg_map = {}
    for b in bookings:
        if b.status in ("Cancelled", "Rejected"):
            continue
        key = b.package_id or 0
        pkg_name = packages_by_id.get(b.package_id, "Custom Inquiry") if b.package_id else "Custom Inquiry"
        pkg_map.setdefault(key, {
            "package_id": b.package_id,
            "package_name": pkg_name,
            "bookings_count": 0,
            "revenue": 0.0,
        })
        pkg_map[key]["bookings_count"] += 1
        if b.status in ("Confirmed", "In Progress", "Completed"):
            pkg_map[key]["revenue"] += float(b.total_amount or 0)
    package_breakdown = sorted(pkg_map.values(), key=lambda x: (-x["bookings_count"], -x["revenue"]))

    return {
        "vendor": _vendor_to_detail(vp, db),
        "stats": {
            "total_bookings": total_bookings,
            "pending_requests": pending_requests,
            "confirmed_bookings": confirmed_bookings,
            "completed_events": completed_events,
            "revenue": revenue,
            "average_rating": vp.average_rating,
            "review_count": vp.review_count,
            "packages_count": db.query(ServicePackage).filter(ServicePackage.vendor_id == vp.id, ServicePackage.is_active == True).count(),
            "portfolio_count": db.query(PortfolioImage).filter(PortfolioImage.vendor_id == vp.id).count(),
        },
        "monthly_series": monthly_series,
        "package_breakdown": package_breakdown,
    }


@router.get("/me/analytics/export")
def export_vendor_analytics_csv(
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    """Export studio monthly confirmed revenue and booking summary as CSV."""
    vp = _get_my_vendor(current_user, db)
    bookings = db.query(Booking).filter(Booking.vendor_id == vp.id).all()
    monthly_map = {}
    for b in bookings:
        if b.status in ("Confirmed", "In Progress", "Completed"):
            key = b.event_date.strftime("%Y-%m")
            monthly_map.setdefault(key, {"bookings": 0, "revenue": 0.0})
            monthly_map[key]["bookings"] += 1
            monthly_map[key]["revenue"] += float(b.total_amount or 0)

    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["Month", "Confirmed/Completed Bookings", "Revenue (INR)"])
    for month in sorted(monthly_map.keys()):
        writer.writerow([month, monthly_map[month]["bookings"], f"{monthly_map[month]['revenue']:.2f}"])

    return Response(
        content=buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename=vendor_{vp.id}_analytics.csv"},
    )


@router.get("/me/profile", response_model=VendorDetailOut)
def get_my_vendor_profile(
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    return _vendor_to_detail(vp, db)


@router.put("/me/profile", response_model=VendorDetailOut)
def update_my_vendor_profile(
    payload: VendorProfileUpdate,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone

    for field in (
        "business_name",
        "tagline",
        "description",
        "city",
        "state",
        "address",
        "years_experience",
        "starting_price",
        "max_capacity",
        "response_time_hours",
        "website",
        "instagram",
    ):
        val = getattr(payload, field)
        if val is not None:
            setattr(vp, field, val)

    if payload.category_ids is not None:
        cats = db.query(VendorCategory).filter(VendorCategory.id.in_(payload.category_ids)).all()
        vp.categories = cats

    db.commit()
    db.refresh(vp)
    return _vendor_to_detail(vp, db)


@router.post("/me/services", response_model=ServiceOut, status_code=201)
def create_service(
    payload: ServiceIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    svc = Service(vendor_id=vp.id, **payload.model_dump())
    db.add(svc)
    db.commit()
    db.refresh(svc)
    return ServiceOut.model_validate(svc)


@router.put("/me/services/{service_id}", response_model=ServiceOut)
def update_service(
    service_id: int,
    payload: ServiceIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    svc = db.query(Service).filter(Service.id == service_id, Service.vendor_id == vp.id).first()
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")
    for k, v in payload.model_dump().items():
        setattr(svc, k, v)
    db.commit()
    db.refresh(svc)
    return ServiceOut.model_validate(svc)


@router.delete("/me/services/{service_id}")
def delete_service(
    service_id: int,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    svc = db.query(Service).filter(Service.id == service_id, Service.vendor_id == vp.id).first()
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found.")
    db.delete(svc)
    db.commit()
    return {"message": "Service deleted."}


@router.post("/me/packages", response_model=PackageOut, status_code=201)
def create_package(
    payload: PackageIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    pkg = ServicePackage(vendor_id=vp.id, **payload.model_dump())
    db.add(pkg)
    db.flush()

    # Keep vendor starting_price synced if lower
    if vp.starting_price == 0 or payload.price < vp.starting_price:
        vp.starting_price = payload.price

    db.commit()
    db.refresh(pkg)
    return PackageOut.model_validate(pkg)


@router.put("/me/packages/{package_id}", response_model=PackageOut)
def update_package(
    package_id: int,
    payload: PackageIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    pkg = db.query(ServicePackage).filter(ServicePackage.id == package_id, ServicePackage.vendor_id == vp.id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Package not found.")
    for k, v in payload.model_dump().items():
        setattr(pkg, k, v)
    db.commit()
    db.refresh(pkg)
    return PackageOut.model_validate(pkg)


@router.delete("/me/packages/{package_id}")
def delete_package(
    package_id: int,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    pkg = db.query(ServicePackage).filter(ServicePackage.id == package_id, ServicePackage.vendor_id == vp.id).first()
    if not pkg:
        raise HTTPException(status_code=404, detail="Package not found.")
    db.delete(pkg)
    db.commit()
    return {"message": "Package deleted."}


@router.post("/me/portfolio", response_model=PortfolioImageOut, status_code=201)
async def upload_portfolio_image(
    file: UploadFile = File(...),
    title: str = Form(...),
    caption: Optional[str] = Form(default=None),
    event_type: Optional[str] = Form(default=None),
    is_cover: bool = Form(default=False),
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)

    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file format. Allowed: JPG, JPEG, PNG, WEBP.",
        )

    content = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB}MB.",
        )
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    try:
        img = Image.open(BytesIO(content))
        img.verify()
    except Exception:
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid image.")

    vendor_dir = settings.UPLOAD_DIR / f"vendor_{vp.id}"
    vendor_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    dest = vendor_dir / filename
    dest.write_bytes(content)

    image_url = f"/uploads/vendor_{vp.id}/{filename}"

    if is_cover:
        db.query(PortfolioImage).filter(PortfolioImage.vendor_id == vp.id).update({"is_cover": False})
        vp.cover_image_url = image_url

    pi = PortfolioImage(
        vendor_id=vp.id,
        title=title.strip(),
        caption=caption,
        image_url=image_url,
        event_type=event_type,
        is_cover=is_cover,
    )
    db.add(pi)
    db.commit()
    db.refresh(pi)
    return PortfolioImageOut.model_validate(pi)


@router.patch("/me/portfolio/{image_id}", response_model=PortfolioImageOut)
def update_portfolio_image(
    image_id: int,
    payload: PortfolioImageUpdateIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    """Update portfolio image metadata (title, caption, event_type, display_order)."""
    vp = _get_my_vendor(current_user, db)
    pi = db.query(PortfolioImage).filter(PortfolioImage.id == image_id, PortfolioImage.vendor_id == vp.id).first()
    if not pi:
        raise HTTPException(status_code=404, detail="Portfolio image not found.")

    if payload.title is not None:
        clean_title = payload.title.strip()
        if not clean_title:
            raise HTTPException(status_code=400, detail="Title cannot be empty.")
        pi.title = clean_title
    if payload.caption is not None:
        pi.caption = payload.caption.strip() or None
    if payload.event_type is not None:
        pi.event_type = payload.event_type.strip() or None
    if payload.display_order is not None:
        pi.display_order = payload.display_order

    db.commit()
    db.refresh(pi)
    return PortfolioImageOut.model_validate(pi)


@router.put("/me/portfolio/{image_id}/cover")
def set_portfolio_cover(
    image_id: int,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    pi = db.query(PortfolioImage).filter(PortfolioImage.id == image_id, PortfolioImage.vendor_id == vp.id).first()
    if not pi:
        raise HTTPException(status_code=404, detail="Portfolio image not found.")
    db.query(PortfolioImage).filter(PortfolioImage.vendor_id == vp.id).update({"is_cover": False})
    pi.is_cover = True
    vp.cover_image_url = pi.image_url
    db.commit()
    return {"message": "Cover image updated.", "cover_image_url": vp.cover_image_url}


@router.delete("/me/portfolio/{image_id}")
def delete_portfolio_image(
    image_id: int,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    pi = db.query(PortfolioImage).filter(PortfolioImage.id == image_id, PortfolioImage.vendor_id == vp.id).first()
    if not pi:
        raise HTTPException(status_code=404, detail="Portfolio image not found.")
    db.delete(pi)
    db.commit()
    return {"message": "Portfolio image deleted."}


@router.get("/me/availability", response_model=List[AvailabilityOut])
def get_my_availability(
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    rows = (
        db.query(Availability)
        .filter(Availability.vendor_id == vp.id)
        .order_by(Availability.date.asc())
        .all()
    )
    return [AvailabilityOut.model_validate(a) for a in rows]


@router.post("/me/availability", response_model=AvailabilityOut)
def set_my_availability(
    payload: AvailabilityIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    existing = (
        db.query(Availability)
        .filter(Availability.vendor_id == vp.id, Availability.date == payload.date)
        .first()
    )
    if existing:
        if existing.status == "booked":
            raise HTTPException(status_code=400, detail="Cannot modify a date locked by a confirmed booking.")
        if payload.status == "available":
            db.delete(existing)
            db.commit()
            return AvailabilityOut(id=0, vendor_id=vp.id, date=payload.date, status="available", note=None)
        existing.status = payload.status
        existing.note = payload.note
        db.commit()
        db.refresh(existing)
        return AvailabilityOut.model_validate(existing)

    if payload.status == "available":
        return AvailabilityOut(id=0, vendor_id=vp.id, date=payload.date, status="available", note=None)

    avail = Availability(vendor_id=vp.id, date=payload.date, status=payload.status, note=payload.note)
    db.add(avail)
    db.commit()
    db.refresh(avail)
    return AvailabilityOut.model_validate(avail)


@router.post("/me/availability/range")
def set_availability_range(
    payload: AvailabilityRangeIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = _get_my_vendor(current_user, db)
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="End date must be on or after start date.")
    if (payload.end_date - payload.start_date).days > 60:
        raise HTTPException(status_code=400, detail="Range cannot exceed 60 days at once.")

    cur = payload.start_date
    updated = 0
    while cur <= payload.end_date:
        existing = (
            db.query(Availability)
            .filter(Availability.vendor_id == vp.id, Availability.date == cur)
            .first()
        )
        if existing and existing.status == "booked":
            cur += timedelta(days=1)
            continue
        if payload.status == "available":
            if existing:
                db.delete(existing)
                updated += 1
        else:
            if existing:
                existing.status = "blocked"
                existing.note = payload.note
            else:
                db.add(Availability(vendor_id=vp.id, date=cur, status="blocked", note=payload.note))
            updated += 1
        cur += timedelta(days=1)

    db.commit()
    return {"message": f"Updated {updated} calendar date(s)."}


@router.get("/{vendor_id}/availability")
def get_public_vendor_availability(
    vendor_id: int,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None,
    db: Session = Depends(get_db),
):
    """Return lightweight upcoming blocked/booked dates for an approved vendor."""
    vp = (
        db.query(VendorProfile)
        .filter(VendorProfile.id == vendor_id, VendorProfile.approval_status == "approved")
        .first()
    )
    if not vp:
        raise HTTPException(status_code=404, detail="Approved vendor not found.")

    start = from_date or date.today()
    avail_q = db.query(Availability).filter(
        Availability.vendor_id == vp.id,
        Availability.date >= start,
        Availability.status.in_(["blocked", "booked"]),
    )
    booking_q = db.query(Booking).filter(
        Booking.vendor_id == vp.id,
        Booking.event_date >= start,
        Booking.status.in_(["Confirmed", "In Progress"]),
    )
    if to_date:
        avail_q = avail_q.filter(Availability.date <= to_date)
        booking_q = booking_q.filter(Booking.event_date <= to_date)

    by_date = {}
    for slot in avail_q.order_by(Availability.date.asc()).all():
        iso = slot.date.isoformat()
        by_date[iso] = {"date": iso, "status": slot.status, "note": slot.note}
    for bk in booking_q.order_by(Booking.event_date.asc()).all():
        iso = bk.event_date.isoformat()
        by_date.setdefault(iso, {"date": iso, "status": "booked", "note": "Confirmed reservation"})

    dates_list = [by_date[k] for k in sorted(by_date.keys())]
    return {
        "vendor_id": vp.id,
        "business_name": vp.business_name,
        "unavailable_dates": dates_list,
    }


@router.get("/{vendor_id_or_slug}", response_model=VendorDetailOut)
def get_vendor_detail(
    vendor_id_or_slug: str,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    q = db.query(VendorProfile).options(joinedload(VendorProfile.categories), joinedload(VendorProfile.user))
    if vendor_id_or_slug.isdigit():
        vp = q.filter(VendorProfile.id == int(vendor_id_or_slug)).first()
    else:
        vp = q.filter(VendorProfile.slug == vendor_id_or_slug).first()

    if not vp:
        raise HTTPException(status_code=404, detail="Vendor not found.")

    # Hide unapproved vendors from public unless owner or admin
    if vp.approval_status != "approved":
        is_owner = current_user and current_user.id == vp.user_id
        is_admin = current_user and current_user.role == "admin"
        if not (is_owner or is_admin):
            raise HTTPException(status_code=404, detail="Vendor is not currently available.")

    # Record recently viewed for customers
    if current_user and current_user.role == "customer":
        cp = db.query(CustomerProfile).filter(CustomerProfile.user_id == current_user.id).first()
        if cp:
            recent = [vid for vid in (cp.recently_viewed_vendor_ids or []) if vid != vp.id]
            recent.insert(0, vp.id)
            cp.recently_viewed_vendor_ids = recent[:10]
            db.commit()

    return _vendor_to_detail(vp, db)
