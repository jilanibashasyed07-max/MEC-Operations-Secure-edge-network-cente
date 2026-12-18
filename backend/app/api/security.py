from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.database.database import get_db
from app.models.models import SecurityEvent, BlockedIP, AuditLog
from app.schemas.schemas import BlockIP
from app.api.auth import get_current_user, require_admin

router = APIRouter(prefix="/api/security", tags=["security"])


@router.get("/events")
def events(db: Session = Depends(get_db), user=Depends(get_current_user)):
    query = db.query(SecurityEvent)
    if user.role.lower() != "admin":
        query = query.filter(SecurityEvent.user_id == user.id)
    return query.order_by(desc(SecurityEvent.created_at)).limit(200).all()


@router.get("/blocked")
def blocked(db: Session = Depends(get_db), user=Depends(require_admin)):
    return db.query(BlockedIP).filter(BlockedIP.is_active == True).all()


@router.post("/block-ip")
def block_ip(payload: BlockIP, db: Session = Depends(get_db), user=Depends(require_admin)):
    existing = db.query(BlockedIP).filter(BlockedIP.ip_address == payload.ip_address).first()
    if existing:
        existing.is_active = True
        existing.reason = payload.reason
    else:
        db.add(BlockedIP(ip_address=payload.ip_address, reason=payload.reason, blocked_by=user.id))
    db.add(AuditLog(user_id=user.id, action="ip.blocked", details=f"Blocked {payload.ip_address}: {payload.reason}"))
    db.commit()
    return {"status": "blocked", "ip_address": payload.ip_address}


@router.post("/unblock-ip")
def unblock_ip(payload: BlockIP, db: Session = Depends(get_db), user=Depends(require_admin)):
    record = db.query(BlockedIP).filter(BlockedIP.ip_address == payload.ip_address).first()
    if not record:
        raise HTTPException(404, "IP address is not blocked")
    record.is_active = False
    db.add(AuditLog(user_id=user.id, action="ip.unblocked", details=f"Unblocked {payload.ip_address}"))
    db.commit()
    return {"status": "unblocked", "ip_address": payload.ip_address}

