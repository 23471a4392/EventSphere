from typing import Optional
from sqlalchemy.orm import Session
from app.models.models import Notification


def notify_user(
    db: Session,
    user_id: int,
    title: str,
    message: str,
    notif_type: str = "system",
    link_url: Optional[str] = None,
) -> Notification:
    notif = Notification(
        user_id=user_id,
        title=title,
        message=message,
        type=notif_type,
        link_url=link_url,
        is_read=False,
    )
    db.add(notif)
    return notif
