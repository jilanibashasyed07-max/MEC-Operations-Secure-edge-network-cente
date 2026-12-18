import math
from sqlalchemy.orm import Session
from app.models.models import EdgeNode, Task, TaskAllocation


WEIGHTS = {
    "latency": 35,
    "distance": 15,
    "cpu": 20,
    "memory": 15,
    "bandwidth": 15,
}


def haversine_km(lat1, lon1, lat2, lon2):
    if lat1 is None or lon1 is None or lat2 is None or lon2 is None:
        return None
    radius = 6371
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    value = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return 2 * radius * math.atan2(math.sqrt(value), math.sqrt(1 - value))


def node_comparison(db: Session, task: Task):
    comparisons = []
    eligible = []
    for node in db.query(EdgeNode).filter(EdgeNode.enabled == True).all():
        cpu_capacity = node.cpu_capacity or node.processing_capacity
        memory_capacity = node.memory_capacity_mb or (100 - node.memory_utilization) * 100
        available_cpu = max(0, cpu_capacity * (1 - node.cpu_utilization / 100))
        available_memory = max(0, memory_capacity * (1 - node.memory_utilization / 100))
        available_bandwidth = node.bandwidth_mbps
        reasons = []
        if node.status != "Online":
            reasons.append(f"{node.status} node")
        if available_cpu < task.required_cpu:
            reasons.append("insufficient CPU")
        required_memory = task.required_memory_mb or task.required_memory
        if available_memory < required_memory:
            reasons.append("insufficient memory")
        if node.latency_ms > task.max_latency_ms:
            reasons.append("latency exceeds maximum")
        if available_bandwidth < task.required_bandwidth:
            reasons.append("insufficient bandwidth")

        distance = haversine_km(task.user_latitude, task.user_longitude,
                                node.latitude, node.longitude)
        estimated_latency = round(
            node.latency_ms
            + (task.task_size_mb / max(available_bandwidth, 1)) * 8
            + (task.required_cpu / max(cpu_capacity, 1)) * 12,
            2,
        )
        comparison = {
            "node_id": node.id,
            "name": node.name,
            "location": node.location,
            "latitude": node.latitude,
            "longitude": node.longitude,
            "status": node.status,
            "available_cpu": round(available_cpu, 2),
            "available_memory_mb": round(available_memory, 2),
            "available_bandwidth_mbps": round(available_bandwidth, 2),
            "latency_ms": round(estimated_latency, 2),
            "distance_km": None if distance is None else round(distance, 2),
            "eligible": not reasons,
            "exclusion_reasons": reasons,
            "score": 0,
        }
        comparisons.append(comparison)
        if not reasons:
            latency_score = max(0, 100 - estimated_latency * 2)
            distance_score = 100 if distance is None else max(0, 100 - distance / 20)
            cpu_score = min(100, available_cpu / max(cpu_capacity, 1) * 100)
            memory_score = min(100, available_memory / max(memory_capacity, 1) * 100)
            bandwidth_score = min(100, available_bandwidth / max(task.required_bandwidth, 1) * 100)
            score = (
                WEIGHTS["latency"] * latency_score / 100
                + WEIGHTS["distance"] * distance_score / 100
                + WEIGHTS["cpu"] * cpu_score / 100
                + WEIGHTS["memory"] * memory_score / 100
                + WEIGHTS["bandwidth"] * bandwidth_score / 100
            )
            comparison["score"] = round(score, 2)
            eligible.append((score, estimated_latency, node, comparison))
    return eligible, comparisons


def allocate_task(db: Session, task: Task, reassigned_by=None, allow_waiting=True, force=False):
    existing = db.query(TaskAllocation).filter(TaskAllocation.task_id == task.id).first()
    if not force and existing and existing.status in ("ASSIGNED", "PROCESSING", "COMPLETED"):
        return existing

    eligible, comparisons = node_comparison(db, task)
    if not eligible:
        exclusion_summary = []
        for item in comparisons:
            if item["exclusion_reasons"]:
                exclusion_summary.append(f"{item['name']}: {', '.join(item['exclusion_reasons'])}")
        reason = "No suitable node: " + ("; ".join(exclusion_summary) if exclusion_summary else "No active nodes available")
        allocation = existing or TaskAllocation(task_id=task.id, user_id=task.created_by)
        allocation.user_id = task.created_by
        allocation.node_id = None
        allocation.score = 0
        allocation.estimated_latency = 0
        allocation.reason = reason
        allocation.status = "WAITING"
        task.status = "WAITING"
        db.add(allocation)
        db.commit()
        db.refresh(allocation)
        return allocation

    score, latency, node, comparison = max(eligible, key=lambda item: item[0])
    allocation = existing or TaskAllocation(task_id=task.id, user_id=task.created_by)
    allocation.user_id = task.created_by
    allocation.node_id = node.id
    allocation.score = round(score, 2)
    allocation.estimated_latency = round(latency, 2)
    allocation.reason = (
        f"Selected {node.name}: satisfies CPU, memory, bandwidth and maximum-latency requirements "
        f"with weighted score {score:.2f}/100."
    )
    allocation.status = "ASSIGNED"
    task.status = "ASSIGNED"
    db.add(allocation)
    db.commit()
    db.refresh(allocation)
    return allocation
