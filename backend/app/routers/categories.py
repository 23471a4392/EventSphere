from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import VendorCategory, VendorProfile
from app.schemas.schemas import CategoryOut

router = APIRouter(prefix="/api/categories", tags=["Categories"])


@router.get("", response_model=List[CategoryOut])
def list_categories(include_inactive: bool = False, db: Session = Depends(get_db)):
    q = db.query(VendorCategory)
    if not include_inactive:
        q = q.filter(VendorCategory.is_active == True)
    categories = q.order_by(VendorCategory.display_order.asc(), VendorCategory.name.asc()).all()

    results: List[CategoryOut] = []
    for cat in categories:
        approved_count = (
            db.query(VendorProfile)
            .filter(
                VendorProfile.approval_status == "approved",
                VendorProfile.categories.any(VendorCategory.id == cat.id),
            )
            .count()
        )
        out = CategoryOut.model_validate(cat)
        out.vendor_count = approved_count
        results.append(out)
    return results


@router.get("/{slug}", response_model=CategoryOut)
def get_category_by_slug(slug: str, db: Session = Depends(get_db)):
    cat = db.query(VendorCategory).filter(VendorCategory.slug == slug).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")
    approved_count = (
        db.query(VendorProfile)
        .filter(
            VendorProfile.approval_status == "approved",
            VendorProfile.categories.any(VendorCategory.id == cat.id),
        )
        .count()
    )
    out = CategoryOut.model_validate(cat)
    out.vendor_count = approved_count
    return out
