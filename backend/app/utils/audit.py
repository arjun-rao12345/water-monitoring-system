from typing import Optional
from sqlalchemy.orm import Session

from app.models import AuditLog, User


def log_action(
    db: Session,
    user: Optional[User],
    action: str,
    entity: Optional[str] = None,
    entity_id: Optional[object] = None,
    details: Optional[str] = None,
) -> None:
    """Record an audit trail entry. Never raises: audit failures must not break the request."""
    try:
        entry = AuditLog(
            username=user.username if user else "system",
            role=user.role if user else "system",
            action=action,
            entity=entity,
            entity_id=str(entity_id) if entity_id is not None else None,
            details=details,
        )
        db.add(entry)
        db.commit()
    except Exception:
        db.rollback()
