from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import (
    AuditLog,
    BlockedIP,
    SecurityEvent,
    SecurityEventReceipt,
    UserPreference,
)
from app.schemas.schemas import BlockIP
from app.api.auth import get_current_user, require_admin

router = APIRouter(prefix="/api/security", tags=["security"])


@router.get("/events")
def events(db: Session = Depends(get_db), user=Depends(get_current_user)):
    preferences = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
    if preferences and (not preferences.notifications_enabled or not preferences.security_alerts):
        return []
    query = db.query(SecurityEvent)
    if user.role.lower() != "admin":
        query = query.filter(or_(SecurityEvent.user_id == user.id, SecurityEvent.user_id.is_(None)))
    rows = query.order_by(desc(SecurityEvent.created_at)).limit(200).all()
    event_ids = [event.id for event in rows]
    read_ids = {
        receipt.event_id
        for receipt in db.query(SecurityEventReceipt)
        .filter(
            SecurityEventReceipt.user_id == user.id,
            SecurityEventReceipt.event_id.in_(event_ids),
        )
        .all()
    } if event_ids else set()
    return [
        {
            "id": event.id,
            "event_type": event.event_type,
            "severity": event.severity,
            "source_ip": event.source_ip,
            "description": event.description,
            "user_id": event.user_id,
            "status": event.status,
            "created_at": event.created_at,
            "is_read": event.id in read_ids,
        }
        for event in rows
    ]


@router.post("/events/{event_id}/read")
def mark_event_read(
    event_id: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):
    event = db.get(SecurityEvent, event_id)
    if not event:
        raise HTTPException(404, "Security event not found")
    if user.role.lower() != "admin" and event.user_id not in (None, user.id):
        raise HTTPException(403, "You can only mark your own notifications as read")
    receipt = db.query(SecurityEventReceipt).filter(
        SecurityEventReceipt.user_id == user.id,
        SecurityEventReceipt.event_id == event.id,
    ).first()
    if not receipt:
        db.add(SecurityEventReceipt(user_id=user.id, event_id=event.id))
        db.commit()
    return {"event_id": event.id, "is_read": True}


@router.get("/blocked")
def blocked(db: Session = Depends(get_db), user=Depends(require_admin)):
    return db.query(BlockedIP).filter(BlockedIP.is_active == True).all()


@router.post("/block-ip")
def block_ip(payload: BlockIP, db: Session = Depends(get_db), user=Depends(require_admin)):
    ip_address = payload.ip_address.compressed
    existing = db.query(BlockedIP).filter(BlockedIP.ip_address == ip_address).first()
    if existing:
        existing.is_active = True
        existing.reason = payload.reason
    else:
        db.add(BlockedIP(ip_address=ip_address, reason=payload.reason, blocked_by=user.id))
    db.add(AuditLog(user_id=user.id, action="ip.blocked", details=f"Blocked {ip_address}: {payload.reason}"))
    db.commit()
    return {"status": "blocked", "ip_address": ip_address}


@router.post("/unblock-ip")
def unblock_ip(payload: BlockIP, db: Session = Depends(get_db), user=Depends(require_admin)):
    ip_address = payload.ip_address.compressed
    record = db.query(BlockedIP).filter(BlockedIP.ip_address == ip_address).first()
    if not record:
        raise HTTPException(404, "IP address is not blocked")
    record.is_active = False
    db.add(AuditLog(user_id=user.id, action="ip.unblocked", details=f"Unblocked {ip_address}"))
    db.commit()
    return {"status": "unblocked", "ip_address": ip_address}

