from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import require_role
from app.models.models import EventChecklistItem, EventPlan, User
from app.schemas.schemas import (
    EventChecklistItemIn,
    EventChecklistItemOut,
    EventPlanIn,
    EventPlanOut,
)

router = APIRouter(prefix="/api/events", tags=["Event Planner"])


def _plan_to_out(plan: EventPlan) -> EventPlanOut:
    items = sorted(plan.checklist_items or [], key=lambda i: (i.is_completed, i.id))
    allocated = sum(float(i.allocated_budget or 0) for i in items)
    return EventPlanOut(
        id=plan.id,
        customer_id=plan.customer_id,
        title=plan.title,
        event_type=plan.event_type,
        event_date=plan.event_date,
        city=plan.city,
        venue_name=plan.venue_name,
        guest_count=plan.guest_count,
        total_budget=plan.total_budget,
        allocated_total=round(allocated, 2),
        notes=plan.notes,
        checklist_items=[EventChecklistItemOut.model_validate(i) for i in items],
        created_at=plan.created_at,
        updated_at=plan.updated_at,
    )


@router.get("", response_model=List[EventPlanOut])
def list_my_events(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    plans = (
        db.query(EventPlan)
        .options(joinedload(EventPlan.checklist_items))
        .filter(EventPlan.customer_id == current_user.id)
        .order_by(EventPlan.created_at.desc())
        .all()
    )
    return [_plan_to_out(p) for p in plans]


@router.post("", response_model=EventPlanOut, status_code=201)
def create_event_plan(
    payload: EventPlanIn,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    plan = EventPlan(customer_id=current_user.id, **payload.model_dump())
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return _plan_to_out(plan)


@router.put("/{event_id}", response_model=EventPlanOut)
def update_event_plan(
    event_id: int,
    payload: EventPlanIn,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(EventPlan)
        .options(joinedload(EventPlan.checklist_items))
        .filter(EventPlan.id == event_id, EventPlan.customer_id == current_user.id)
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="Event plan not found.")
    for k, v in payload.model_dump().items():
        setattr(plan, k, v)
    db.commit()
    db.refresh(plan)
    return _plan_to_out(plan)


@router.delete("/{event_id}")
def delete_event_plan(
    event_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    plan = db.query(EventPlan).filter(EventPlan.id == event_id, EventPlan.customer_id == current_user.id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Event plan not found.")
    db.delete(plan)
    db.commit()
    return {"message": "Event plan deleted."}


@router.post("/{event_id}/checklist", response_model=EventChecklistItemOut, status_code=201)
def add_checklist_item(
    event_id: int,
    payload: EventChecklistItemIn,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    plan = db.query(EventPlan).filter(EventPlan.id == event_id, EventPlan.customer_id == current_user.id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Event plan not found.")
    item = EventChecklistItem(event_plan_id=plan.id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return EventChecklistItemOut.model_validate(item)


@router.patch("/{event_id}/checklist/{item_id}/toggle", response_model=EventChecklistItemOut)
def toggle_checklist_item(
    event_id: int,
    item_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    plan = db.query(EventPlan).filter(EventPlan.id == event_id, EventPlan.customer_id == current_user.id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Event plan not found.")
    item = (
        db.query(EventChecklistItem)
        .filter(EventChecklistItem.id == item_id, EventChecklistItem.event_plan_id == plan.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Checklist item not found.")
    item.is_completed = not item.is_completed
    db.commit()
    db.refresh(item)
    return EventChecklistItemOut.model_validate(item)


@router.delete("/{event_id}/checklist/{item_id}")
def delete_checklist_item(
    event_id: int,
    item_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    plan = db.query(EventPlan).filter(EventPlan.id == event_id, EventPlan.customer_id == current_user.id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Event plan not found.")
    item = (
        db.query(EventChecklistItem)
        .filter(EventChecklistItem.id == item_id, EventChecklistItem.event_plan_id == plan.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Checklist item not found.")
    db.delete(item)
    db.commit()
    return {"message": "Checklist item deleted."}
