import uuid
import time
from sqlalchemy.orm import Session
from app.models.models import EdgeNode, Task, TaskAllocation, FailoverEvent, SecurityEvent
from app.services.allocation import node_comparison


def recover_task(db: Session, task: Task, previous_node: EdgeNode | None, reason: str):
    existing_event = db.query(FailoverEvent).filter(
        FailoverEvent.task_id == task.id,
        FailoverEvent.status.in_(("RECOVERED", "FAILED")),
        FailoverEvent.previous_node_id == (previous_node.id if previous_node else None),
    ).first()
    if existing_event:
        return existing_event

    execution_id = f"{task.id}:{uuid.uuid4().hex}"
    started = time.time()
    eligible, comparisons = node_comparison(db, task)
    eligible = [item for item in eligible if not previous_node or item[2].id != previous_node.id]

    if eligible:
        score, latency, node, comparison = max(eligible, key=lambda item: item[0])
        allocation = TaskAllocation(
            task_id=task.id, user_id=task.created_by, node_id=node.id,
            score=round(score, 2), estimated_latency=round(latency, 2),
            reason=f"Automatic failover to {node.name}: previous node unavailable. {reason}",
            status="ASSIGNED",
        )
        db.add(allocation)
        task.status = "ASSIGNED"
        event_status = "RECOVERED"
        replacement_id = node.id
        event_reason = f"{reason}. Reassigned to {node.name}."
    else:
        allocation = TaskAllocation(
            task_id=task.id, user_id=task.created_by, node_id=None,
            score=0, estimated_latency=0,
            reason=f"Automatic failover failed: no suitable replacement node. {reason}",
            status="WAITING",
        )
        db.add(allocation)
        task.status = "WAITING"
        event_status = "FAILED"
        replacement_id = None
        event_reason = f"{reason}. No suitable replacement node."

    db.flush()
    event = FailoverEvent(
        task_id=task.id, user_id=task.created_by,
        previous_node_id=previous_node.id if previous_node else None,
        replacement_node_id=replacement_id,
        reason=event_reason, status=event_status,
        recovery_duration_ms=int((time.time() - started) * 1000),
        execution_id=execution_id,
    )
    db.add(event)
    db.add(SecurityEvent(
        event_type="Automatic failover",
        severity="High" if event_status == "FAILED" else "Medium",
        source_ip="SIMULATED",
        description=event_reason,
        user_id=task.created_by,
        status="Open",
    ))
    db.commit()
    db.refresh(event)
    return event


def failover_for_node(db: Session, node: EdgeNode, reason: str):
    allocations = db.query(TaskAllocation).filter(
        TaskAllocation.node_id == node.id,
        TaskAllocation.status.in_(("ASSIGNED", "PROCESSING")),
    ).all()
    task_ids = list(dict.fromkeys(allocation.task_id for allocation in allocations))
    events = []
    for task_id in task_ids:
        task = db.get(Task, task_id)
        if not task or task.status not in ("ASSIGNED", "PROCESSING"):
            continue
        event = recover_task(db, task, node, reason)
        events.append(event)
    return events
