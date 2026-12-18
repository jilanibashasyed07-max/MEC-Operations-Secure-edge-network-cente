from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import FailoverEvent, Task
from app.schemas.schemas import FailoverRetry
from app.api.auth import get_current_user, require_admin
from app.services.failover import recover_task

router = APIRouter(prefix="/api/failover", tags=["failover"])


@router.get("/events")
def events(db: Session = Depends(get_db), user=Depends(get_current_user)):
    query = db.query(FailoverEvent)
    if user.role.lower() != "admin":
        query = query.filter(FailoverEvent.user_id == user.id)
    return query.order_by(desc(FailoverEvent.created_at)).limit(500).all()


@router.get("/history")
def history(db: Session = Depends(get_db), user=Depends(get_current_user)):
    return events(db=db, user=user)


@router.post("/retry")
def retry(payload: FailoverRetry, db: Session = Depends(get_db), user=Depends(require_admin)):
    task = db.get(Task, payload.task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    if task.status not in ("WAITING", "FAILED"):
        raise HTTPException(409, "Task is not eligible for failover retry")
    event = recover_task(db, task, None, "Manual failover retry")
    return event


@router.get("/statistics")
def statistics(db: Session = Depends(get_db), user=Depends(get_current_user)):
    query = db.query(FailoverEvent)
    if user.role.lower() != "admin":
        query = query.filter(FailoverEvent.user_id == user.id)
    rows = query.all()
    return {
        "total_failures": len(rows),
        "active_events": sum(row.status not in ("RECOVERED", "FAILED") for row in rows),
        "recovered_tasks": sum(row.status == "RECOVERED" for row in rows),
        "failed_recovery_attempts": sum(row.status == "FAILED" for row in rows),
        "average_recovery_ms": round(sum(row.recovery_duration_ms for row in rows) / len(rows), 2) if rows else 0,
    }
