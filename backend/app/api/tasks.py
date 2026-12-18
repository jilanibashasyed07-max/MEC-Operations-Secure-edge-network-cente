from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import Task, EdgeNode, TaskAllocation
from app.schemas.schemas import TaskCreate, TaskOut, AllocationOut, TaskPriorityUpdate, TaskStatusUpdate
from app.api.auth import get_current_user, require_admin
from app.services.allocation import allocate_task, node_comparison

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.post("", status_code=201)
def create_task(payload: TaskCreate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    data = payload.model_dump()
    data["required_memory_mb"] = payload.required_memory_mb or payload.required_memory
    data["required_memory"] = payload.required_memory_mb or payload.required_memory
    task = Task(**data, created_by=user.id, status="PENDING")
    db.add(task)
    db.commit()
    db.refresh(task)
    allocation = allocate_task(db, task)
    db.refresh(task)
    eligible, comparisons = node_comparison(db, task)
    node = db.get(EdgeNode, allocation.node_id) if allocation.node_id else None
    return {
        "task": task,
        "allocation": allocation,
        "selected_node": node,
        "eligible_nodes": comparisons,
    }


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


@router.patch("/{task_id}/priority")
def update_priority(task_id: int, payload: TaskPriorityUpdate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    if user.role.lower() != "admin" and task.created_by != user.id:
        raise HTTPException(403, "You can only change priority for your own tasks")
    task.priority = payload.priority
    db.commit()
    db.refresh(task)
    return task


@router.patch("/{task_id}/status")
def update_status(task_id: int, payload: TaskStatusUpdate, db: Session = Depends(get_db), user=Depends(get_current_user)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    if user.role.lower() != "admin" and task.created_by != user.id:
        raise HTTPException(403, "You can only update status for your own tasks")
    allowed = {
        "PENDING": {"ASSIGNED", "WAITING", "FAILED"},
        "WAITING": {"ASSIGNED", "FAILED", "PENDING"},
        "ASSIGNED": {"PROCESSING", "WAITING", "FAILED"},
        "PROCESSING": {"COMPLETED", "FAILED", "WAITING"},
        "COMPLETED": set(),
        "FAILED": {"WAITING", "ASSIGNED"},
    }
    if payload.status not in allowed.get(task.status, set()) and task.status != payload.status:
        raise HTTPException(409, f"Cannot transition task status from {task.status} to {payload.status}")
    task.status = payload.status
    allocation = db.query(TaskAllocation).filter(TaskAllocation.task_id == task.id).first()
    if allocation and payload.status in ("ASSIGNED", "PROCESSING", "COMPLETED", "FAILED", "WAITING"):
        allocation.status = payload.status
    db.commit()
    db.refresh(task)
    return task


@router.post("/{task_id}/allocate", response_model=AllocationOut)
def allocate(task_id: int, db: Session = Depends(get_db), user=Depends(require_admin)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    return allocate_task(db, task, force=True)


@router.get("/{task_id}/allocation")
def allocation_detail(task_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    if user.role.lower() != "admin" and task.created_by != user.id:
        raise HTTPException(403, "You can only access your own tasks")
    allocation = db.query(TaskAllocation).filter(TaskAllocation.task_id == task_id).order_by(TaskAllocation.created_at.desc()).first()
    eligible, comparisons = node_comparison(db, task)
    node = db.get(EdgeNode, allocation.node_id) if allocation and allocation.node_id else None
    return {"task": task, "allocation": allocation, "selected_node": node, "eligible_nodes": comparisons}


@router.post("/{task_id}/reassign")
def reassign(task_id: int, payload: dict, db: Session = Depends(get_db), user=Depends(require_admin)):
    node_id = payload.get("node_id")
    task = db.get(Task, task_id)
    node = db.get(EdgeNode, node_id) if node_id else None
    if not task or not node:
        raise HTTPException(404, "Task or edge node not found")
    eligible, comparisons = node_comparison(db, task)
    comparison = next((item for item in comparisons if item["node_id"] == node.id), None)
    if not comparison or not comparison["eligible"]:
        raise HTTPException(400, "Selected node is not available for this task")
    allocation = db.query(TaskAllocation).filter(TaskAllocation.task_id == task.id).first()
    if not allocation:
        allocation = TaskAllocation(task_id=task.id, user_id=task.created_by)
    allocation.node_id = node.id
    allocation.score = comparison["score"]
    allocation.estimated_latency = comparison["latency_ms"]
    allocation.reason = f"Administrator reassigned task to {node.name}: node satisfies current task requirements."
    allocation.status = "ASSIGNED"
    task.status = "ASSIGNED"
    db.add(allocation)
    db.commit()
    db.refresh(allocation)
    return allocation


@router.post("/{task_id}/retry")
def retry_allocation(task_id: int, db: Session = Depends(get_db), user=Depends(get_current_user)):
    task = db.get(Task, task_id)
    if not task:
        raise HTTPException(404, "Task not found")
    if user.role.lower() != "admin" and task.created_by != user.id:
        raise HTTPException(403, "You can only retry your own tasks")
    if task.status not in ("WAITING", "FAILED"):
        raise HTTPException(409, "Only WAITING or FAILED tasks can be retried")
    allocation = allocate_task(db, task)
    db.refresh(task)
    return {"task": task, "allocation": allocation}

