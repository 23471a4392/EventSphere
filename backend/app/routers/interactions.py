from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, require_role
from app.models.models import (
    Booking,
    Conversation,
    Favorite,
    Message,
    Notification,
    Report,
    Review,
    User,
    VendorProfile,
)
from app.schemas.schemas import (
    CategoryOut,
    ConversationCreate,
    ConversationOut,
    MessageCreate,
    MessageOut,
    NotificationOut,
    ReportCreate,
    ReportOut,
    ReviewCreate,
    ReviewOut,
    ReviewReplyIn,
    VendorCardOut,
)
from app.services.notifications import notify_user
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api", tags=["Interactions"])


def _recompute_vendor_rating(db: Session, vendor_id: int) -> None:
    vp = db.query(VendorProfile).filter(VendorProfile.id == vendor_id).first()
    if not vp:
        return
    revs = db.query(Review).filter(Review.vendor_id == vendor_id, Review.is_hidden == False).all()
    vp.review_count = len(revs)
    vp.average_rating = round(sum(r.rating for r in revs) / len(revs), 2) if revs else 0.0


# ---------- Favorites ----------
@router.get("/favorites", response_model=List[VendorCardOut])
def list_favorites(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    favs = (
        db.query(Favorite)
        .options(joinedload(Favorite.vendor).joinedload(VendorProfile.categories))
        .filter(Favorite.customer_id == current_user.id)
        .order_by(Favorite.created_at.desc())
        .all()
    )
    out = []
    for f in favs:
        vp = f.vendor
        if vp and vp.approval_status == "approved":
            out.append(
                VendorCardOut(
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
            )
    return out


@router.post("/favorites/{vendor_id}/toggle")
def toggle_favorite(
    vendor_id: int,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.id == vendor_id, VendorProfile.approval_status == "approved").first()
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor not found.")
    existing = (
        db.query(Favorite)
        .filter(Favorite.customer_id == current_user.id, Favorite.vendor_id == vendor_id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"favorited": False, "vendor_id": vendor_id}
    db.add(Favorite(customer_id=current_user.id, vendor_id=vendor_id))
    db.commit()
    return {"favorited": True, "vendor_id": vendor_id}


# ---------- Reviews ----------
@router.get("/reviews/my", response_model=List[ReviewOut])
def get_my_reviews(
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Review)
        .options(joinedload(Review.customer))
        .filter(Review.customer_id == current_user.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    out = []
    for r in rows:
        ro = ReviewOut.model_validate(r)
        ro.customer_name = current_user.full_name
        out.append(ro)
    return out


@router.get("/reviews/vendor", response_model=List[ReviewOut])
def get_vendor_reviews(
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
    if not vp:
        raise HTTPException(status_code=404, detail="Vendor profile not found.")
    rows = (
        db.query(Review)
        .options(joinedload(Review.customer))
        .filter(Review.vendor_id == vp.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    out = []
    for r in rows:
        ro = ReviewOut.model_validate(r)
        ro.customer_name = r.customer.full_name if r.customer else "Client"
        out.append(ro)
    return out


@router.post("/reviews", response_model=ReviewOut, status_code=201)
def create_review(
    payload: ReviewCreate,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    booking = (
        db.query(Booking)
        .filter(Booking.id == payload.booking_id, Booking.customer_id == current_user.id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    if booking.status not in ("Confirmed", "In Progress", "Completed"):
        raise HTTPException(status_code=400, detail="Reviews can only be submitted for confirmed or completed bookings.")

    existing = (
        db.query(Review)
        .filter(Review.booking_id == booking.id, Review.customer_id == current_user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="You have already submitted a review for this booking.")

    rev = Review(
        vendor_id=booking.vendor_id,
        customer_id=current_user.id,
        booking_id=booking.id,
        rating=payload.rating,
        title=payload.title,
        comment=payload.comment.strip(),
    )
    db.add(rev)
    db.flush()
    _recompute_vendor_rating(db, booking.vendor_id)

    vp = db.query(VendorProfile).filter(VendorProfile.id == booking.vendor_id).first()
    if vp:
        notify_user(
            db,
            vp.user_id,
            "New Client Review",
            f"{current_user.full_name} rated your studio {payload.rating}/5 stars.",
            notif_type="review",
            link_url="/vendor/reviews",
        )

    db.commit()
    db.refresh(rev)
    ro = ReviewOut.model_validate(rev)
    ro.customer_name = current_user.full_name
    return ro


@router.post("/reviews/{review_id}/reply", response_model=ReviewOut)
def reply_to_review(
    review_id: int,
    payload: ReviewReplyIn,
    current_user: User = Depends(require_role("vendor")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
    rev = (
        db.query(Review)
        .options(joinedload(Review.customer))
        .filter(Review.id == review_id, Review.vendor_id == (vp.id if vp else -1))
        .first()
    )
    if not rev:
        raise HTTPException(status_code=404, detail="Review not found.")
    rev.vendor_reply = payload.reply.strip()
    rev.vendor_replied_at = datetime.now(timezone.utc)
    notify_user(
        db,
        rev.customer_id,
        "Vendor Replied to Your Review",
        f"{vp.business_name} responded to your review.",
        notif_type="review",
        link_url=f"/vendors/{vp.id}",
    )
    db.commit()
    db.refresh(rev)
    ro = ReviewOut.model_validate(rev)
    ro.customer_name = rev.customer.full_name if rev.customer else "Client"
    return ro


# ---------- Messaging ----------
@router.get("/conversations", response_model=List[ConversationOut])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Conversation).options(joinedload(Conversation.customer), joinedload(Conversation.vendor))
    if current_user.role == "customer":
        q = q.filter(Conversation.customer_id == current_user.id)
    elif current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp:
            return []
        q = q.filter(Conversation.vendor_id == vp.id)
    convs = q.order_by(Conversation.last_message_at.desc()).all()

    out = []
    for c in convs:
        unread = (
            db.query(Message)
            .filter(Message.conversation_id == c.id, Message.sender_id != current_user.id, Message.is_read == False)
            .count()
        )
        last_msg = (
            db.query(Message)
            .filter(Message.conversation_id == c.id)
            .order_by(Message.created_at.desc())
            .first()
        )
        out.append(
            ConversationOut(
                id=c.id,
                customer_id=c.customer_id,
                customer_name=c.customer.full_name if c.customer else "Customer",
                vendor_id=c.vendor_id,
                vendor_name=c.vendor.business_name if c.vendor else "Vendor",
                vendor_cover_image=c.vendor.cover_image_url if c.vendor else None,
                booking_id=c.booking_id,
                subject=c.subject,
                last_message_at=c.last_message_at,
                unread_count=unread,
                last_message=last_msg.content if last_msg else None,
            )
        )
    return out


@router.post("/conversations", response_model=ConversationOut, status_code=201)
def start_or_message_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(require_role("customer")),
    db: Session = Depends(get_db),
):
    vp = db.query(VendorProfile).filter(VendorProfile.id == payload.vendor_id).first()
    if not vp or vp.approval_status != "approved":
        raise HTTPException(status_code=404, detail="Approved vendor not found.")

    conv = (
        db.query(Conversation)
        .filter(Conversation.customer_id == current_user.id, Conversation.vendor_id == vp.id)
        .first()
    )
    now = datetime.now(timezone.utc)
    if not conv:
        conv = Conversation(
            customer_id=current_user.id,
            vendor_id=vp.id,
            booking_id=payload.booking_id,
            subject=payload.subject.strip(),
            last_message_at=now,
        )
        db.add(conv)
        db.flush()
    else:
        conv.last_message_at = now

    msg = Message(
        conversation_id=conv.id,
        sender_id=current_user.id,
        content=payload.initial_message.strip(),
        is_read=False,
    )
    db.add(msg)

    notify_user(
        db,
        vp.user_id,
        "New Client Message",
        f"{current_user.full_name} sent an inquiry: {payload.initial_message[:90]}",
        notif_type="message",
        link_url="/vendor/messages",
    )
    db.commit()
    db.refresh(conv)
    return ConversationOut(
        id=conv.id,
        customer_id=conv.customer_id,
        customer_name=current_user.full_name,
        vendor_id=conv.vendor_id,
        vendor_name=vp.business_name,
        vendor_cover_image=vp.cover_image_url,
        booking_id=conv.booking_id,
        subject=conv.subject,
        last_message_at=conv.last_message_at,
        unread_count=0,
        last_message=msg.content,
    )


def _get_authorized_conversation(db: Session, conversation_id: int, current_user: User) -> Conversation:
    conv = (
        db.query(Conversation)
        .options(joinedload(Conversation.vendor))
        .filter(Conversation.id == conversation_id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if current_user.role == "customer" and conv.customer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied.")
    if current_user.role == "vendor":
        vp = db.query(VendorProfile).filter(VendorProfile.user_id == current_user.id).first()
        if not vp or conv.vendor_id != vp.id:
            raise HTTPException(status_code=403, detail="Access denied.")
    return conv


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageOut])
def get_messages(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_authorized_conversation(db, conversation_id, current_user)

    # Mark incoming messages as read
    db.query(Message).filter(
        Message.conversation_id == conv.id,
        Message.sender_id != current_user.id,
        Message.is_read == False,
    ).update({"is_read": True})
    db.commit()

    msgs = (
        db.query(Message)
        .options(joinedload(Message.sender))
        .filter(Message.conversation_id == conv.id)
        .order_by(Message.created_at.asc())
        .all()
    )
    return [
        MessageOut(
            id=m.id,
            conversation_id=m.conversation_id,
            sender_id=m.sender_id,
            sender_name=m.sender.full_name if m.sender else "User",
            sender_role=m.sender.role if m.sender else "customer",
            content=m.content,
            is_read=m.is_read,
            created_at=m.created_at,
        )
        for m in msgs
    ]


@router.post("/conversations/{conversation_id}/read")
def mark_conversation_read(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Mark all incoming messages in an authorized conversation as read without fetching history."""
    conv = _get_authorized_conversation(db, conversation_id, current_user)
    marked_count = (
        db.query(Message)
        .filter(
            Message.conversation_id == conv.id,
            Message.sender_id != current_user.id,
            Message.is_read == False,
        )
        .update({"is_read": True})
    )
    db.commit()
    return {"conversation_id": conv.id, "marked_read": marked_count}


@router.post("/conversations/{conversation_id}/messages", response_model=MessageOut, status_code=201)
def send_message(
    conversation_id: int,
    payload: MessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_authorized_conversation(db, conversation_id, current_user)

    msg = Message(
        conversation_id=conv.id,
        sender_id=current_user.id,
        content=payload.content.strip(),
        is_read=False,
    )
    conv.last_message_at = datetime.now(timezone.utc)
    db.add(msg)

    recipient_id = conv.vendor.user_id if current_user.id == conv.customer_id else conv.customer_id
    link = "/vendor/messages" if current_user.role == "customer" else "/messages"
    notify_user(
        db,
        recipient_id,
        f"New Message from {current_user.full_name}",
        payload.content.strip()[:120],
        notif_type="message",
        link_url=link,
    )

    db.commit()
    db.refresh(msg)
    out = MessageOut(
        id=msg.id,
        conversation_id=msg.conversation_id,
        sender_id=msg.sender_id,
        sender_name=current_user.full_name,
        sender_role=current_user.role,
        content=msg.content,
        is_read=msg.is_read,
        created_at=msg.created_at,
    )
    ws_manager.dispatch(
        recipient_id,
        {
            "event": "chat_message",
            "data": out.model_dump(mode="json"),
        },
    )
    return out


# ---------- Notifications ----------
@router.get("/notifications", response_model=List[NotificationOut])
def get_notifications(
    unread_only: bool = False,
    notif_type: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Notification).filter(Notification.user_id == current_user.id)
    if unread_only:
        q = q.filter(Notification.is_read == False)
    if notif_type and notif_type != "all":
        q = q.filter(Notification.type == notif_type)
    return [NotificationOut.model_validate(n) for n in q.order_by(Notification.created_at.desc()).limit(60).all()]


@router.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = db.query(Notification).filter(Notification.id == notification_id, Notification.user_id == current_user.id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found.")
    n.is_read = True
    db.commit()
    return {"message": "Marked as read."}


@router.post("/notifications/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(Notification.user_id == current_user.id, Notification.is_read == False).update(
        {"is_read": True}
    )
    db.commit()
    return {"message": "All notifications marked as read."}


@router.delete("/notifications/clear-read")
def clear_read_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete read notifications for the current user."""
    deleted = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id, Notification.is_read == True)
        .delete(synchronize_session=False)
    )
    db.commit()
    return {"deleted": deleted, "message": "Read notifications cleared."}


# ---------- Reports ----------
@router.post("/reports", response_model=ReportOut, status_code=201)
def submit_report(
    payload: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.target_type == "review":
        rev = db.query(Review).filter(Review.id == payload.target_id).first()
        if not rev:
            raise HTTPException(status_code=404, detail="Target review not found.")
        rev.is_reported = True

    rep = Report(
        reporter_id=current_user.id,
        target_type=payload.target_type,
        target_id=payload.target_id,
        reason=payload.reason.strip(),
        details=payload.details,
        status="open",
    )
    db.add(rep)
    admins = db.query(User).filter(User.role == "admin", User.is_active == True).all()
    for adm in admins:
        notify_user(
            db,
            adm.id,
            "New Content Report",
            f"{current_user.full_name} reported {payload.target_type} #{payload.target_id}: {payload.reason}",
            notif_type="admin",
            link_url="/admin/moderation",
        )
    db.commit()
    db.refresh(rep)
    out = ReportOut.model_validate(rep)
    out.reporter_name = current_user.full_name
    return out
