from sqlalchemy.orm import Session
from app.models.models import EdgeNode, Task, TaskAllocation


def allocate_task(db: Session, task: Task):
    candidates = []
    for node in db.query(EdgeNode).filter(EdgeNode.enabled == True, EdgeNode.status == "Online").all():
        available_cpu = 100 - node.cpu_utilization
        available_memory = 100 - node.memory_utilization
        if available_cpu < task.required_cpu or available_memory < task.required_memory:
            continue
        if node.processing_capacity < task.required_cpu:
            continue
        latency = node.latency_ms + (task.required_cpu / max(node.processing_capacity, 1)) * 18
        cpu_score = available_cpu * 0.30
        memory_score = available_memory * 0.25
        bandwidth_score = min(node.bandwidth_mbps, task.required_bandwidth * 10) / max(task.required_bandwidth * 10, 1) * 25
        latency_score = max(0, 25 - latency * 0.25)
        score = cpu_score + memory_score + bandwidth_score + latency_score
        candidates.append((score, latency, node))

    if not candidates:
        allocation = TaskAllocation(task_id=task.id, node_id=None, score=0, estimated_latency=0,
                                    reason="No node has sufficient capacity or an enabled Online status.", status="Rejected")
        task.status = "Rejected"
        db.add(allocation)
        db.commit()
        db.refresh(allocation)
        return allocation

    score, latency, node = max(candidates, key=lambda item: item[0])
    allocation = TaskAllocation(
        task_id=task.id, node_id=node.id, score=round(score, 2), estimated_latency=round(latency, 2),
        reason=f"Selected {node.name}: lowest combined latency/load risk and sufficient CPU, memory, and bandwidth.",
        status="Allocated",
    )
    task.status = "Allocated"
    db.add(allocation)
    db.commit()
    db.refresh(allocation)
    return allocation

