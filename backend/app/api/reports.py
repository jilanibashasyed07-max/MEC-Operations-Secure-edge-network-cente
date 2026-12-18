from datetime import datetime
from fastapi import APIRouter, Depends, Response
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import AIReport, TaskAllocation, Task, SecurityEvent
from app.api.auth import get_current_user

router = APIRouter(prefix="/api/reports", tags=["reports"])


@router.get("")
def reports(db: Session = Depends(get_db), user=Depends(get_current_user)):
    query = db.query(AIReport)
    if user.role.lower() != "admin":
        query = query.filter(AIReport.created_by == user.id)
    return query.order_by(desc(AIReport.created_at)).limit(100).all()


@router.get("/export")
def export(db: Session = Depends(get_db), user=Depends(get_current_user)):
    lines = ["task_id,node_id,status,score,estimated_latency,created_at"]
    query = db.query(TaskAllocation).join(Task, TaskAllocation.task_id == Task.id)
    if user.role.lower() != "admin":
        query = query.filter(Task.created_by == user.id)
    for allocation in query.order_by(desc(TaskAllocation.created_at)).all():
        lines.append(",".join(str(value).replace(",", " ") for value in (
            allocation.task_id, allocation.node_id or "", allocation.status, allocation.score,
            allocation.estimated_latency, allocation.created_at.isoformat())))
    return Response("\n".join(lines), media_type="text/csv",
                    headers={"Content-Disposition": "attachment; filename=mec_allocations.csv"})
