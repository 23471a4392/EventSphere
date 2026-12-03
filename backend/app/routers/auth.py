import re
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.models import (
    CustomerProfile,
    PlatformSetting,
    User,
    VendorCategory,
    VendorProfile,
)
from app.schemas.schemas import (
    CustomerProfileOut,
    CustomerProfileUpdate,
    CustomerRegisterRequest,
    LoginRequest,
    PasswordChangeRequest,
    TokenResponse,
    UserSummary,
    VendorRegisterRequest,
)
from app.services.notifications import notify_user
from app.services.sample_assets import ensure_sample_asset

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "vendor"


@router.post("/register/customer", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_customer(payload: CustomerRegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        role="customer",
    )
    db.add(user)
    db.flush()

    profile = CustomerProfile(
        user_id=user.id,
        city=payload.city,
        preferred_event_types=[],
    )
    db.add(profile)
    notify_user(
        db,
        user.id,
        "Welcome to EventSphere",
        "Explore verified artisans, compare packages, and craft your celebration.",
        notif_type="system",
        link_url="/vendors",
    )
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.post("/register/vendor", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register_vendor(payload: VendorRegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    auto_approve_setting = (
        db.query(PlatformSetting).filter(PlatformSetting.key == "auto_approve_vendors").first()
    )
    auto_approve = auto_approve_setting and auto_approve_setting.value.lower() == "true"

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        full_name=payload.full_name.strip(),
        phone=payload.phone,
        role="vendor",
    )
    db.add(user)
    db.flush()

    base_slug = _slugify(payload.business_name)
    slug = base_slug
    counter = 1
    while db.query(VendorProfile).filter(VendorProfile.slug == slug).first():
        counter += 1
        slug = f"{base_slug}-{counter}"

    cover_url = ensure_sample_asset(
        f"vendor_custom_{slug}.svg",
        payload.business_name,
        f"{payload.city} • Artisanal Partner",
        primary="#641E35",
        accent="#C9A66B",
        bg="#2B1018",
        motif_idx=0,
    )

    vp = VendorProfile(
        user_id=user.id,
        business_name=payload.business_name.strip(),
        slug=slug,
        tagline=payload.tagline or "Curated celebration services",
        description=payload.description or "",
        city=payload.city.strip(),
        state=payload.state,
        years_experience=payload.years_experience,
        starting_price=payload.starting_price,
        approval_status="approved" if auto_approve else "pending",
        is_verified=False,
        is_featured=False,
        cover_image_url=cover_url,
        is_sample_data=False,
    )

    if payload.category_ids:
        cats = db.query(VendorCategory).filter(VendorCategory.id.in_(payload.category_ids)).all()
        vp.categories = cats

    db.add(vp)
    db.flush()

    notify_user(
        db,
        user.id,
        "Vendor Studio Created",
        "Your business profile is submitted for admin verification. You can already add packages and portfolio items."
        if not auto_approve
        else "Your vendor studio has been approved and is now live on EventSphere!",
        notif_type="system",
        link_url="/vendor/dashboard",
    )

    # Notify admins
    admins = db.query(User).filter(User.role == "admin", User.is_active == True).all()
    for admin in admins:
        notify_user(
            db,
            admin.id,
            "New Vendor Registration",
            f"{vp.business_name} ({vp.city}) registered and awaits approval.",
            notif_type="admin",
            link_url="/admin/vendors",
        )

    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated.")
    if user.is_suspended:
        raise HTTPException(
            status_code=403,
            detail=f"Account suspended: {user.suspension_reason or 'Contact administrator.'}",
        )

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = {
        "user": UserSummary.model_validate(current_user),
        "customer_profile": None,
        "vendor_profile_id": None,
        "vendor_approval_status": None,
    }
    if current_user.role == "customer":
        cp = db.query(CustomerProfile).filter(CustomerProfile.user_id == current_user.id).first()
        if not cp:
            cp = CustomerProfile(user_id=current_user.id)
            db.add(cp)
            db.commit()
            db.refresh(cp)
        result["customer_profile"] = CustomerProfileOut.model_validate(cp)
    elif current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if vp:
            result["vendor_profile_id"] = vp.id
            result["vendor_approval_status"] = vp.approval_status
            result["vendor_business_name"] = vp.business_name
    return result


@router.put("/me/customer-profile")
def update_customer_profile(
    payload: CustomerProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role not in ("customer", "admin"):
        raise HTTPException(status_code=403, detail="Only customers can update customer profile details.")

    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.phone is not None:
        current_user.phone = payload.phone

    cp = db.query(CustomerProfile).filter(CustomerProfile.user_id == current_user.id).first()
    if not cp:
        cp = CustomerProfile(user_id=current_user.id)
        db.add(cp)
        db.flush()

    for field in ("city", "state", "preferred_event_types", "default_budget", "bio", "notification_preferences"):
        val = getattr(payload, field)
        if val is not None:
            setattr(cp, field, val)

    db.commit()
    db.refresh(current_user)
    db.refresh(cp)
    return {
        "user": UserSummary.model_validate(current_user),
        "customer_profile": CustomerProfileOut.model_validate(cp),
    }


@router.post("/change-password")
def change_password(
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if payload.current_password == payload.new_password:
        raise HTTPException(status_code=400, detail="New password must differ from current password.")

    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated successfully."}
