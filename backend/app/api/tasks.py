from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import Task
from app.schemas.schemas import TaskCreate, TaskOut, AllocationOut
from app.api.auth import get_current_user, require_admin
from app.services.allocation import allocate_task

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.post("", response_model=TaskOut, status_code=201)
def create_task(payload: TaskCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    task = Task(**payload.model_dump(), created_by=user.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.get("", response_model=list[TaskOut])
def list_tasks(db: Session = Depends(get_db), user=Depends(get_current_user)):
    query = db.query(Task)
    if user.role.lower() != "admin":
        query = query.filter(Task.created_by == user.id)
    return query.order_by(Task.id.desc()).limit(200).all()


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    if user.role.lower() != "admin" and task.created_by != user.id:
        raise HTTPException(403, "You can only access your own tasks")
    return task


@router.post("/{task_id}/allocate", response_model=AllocationOut)
def allocate(task_id: int, db: Session = Depends(get_db), user=Depends(require_admin)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    return allocate_task(db, task)

