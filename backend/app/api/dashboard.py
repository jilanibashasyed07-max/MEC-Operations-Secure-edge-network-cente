from fastapi import APIRouter, Depends
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import EdgeNode, NetworkMetric, Task, TaskAllocation, SecurityEvent
from app.api.auth import get_current_user, require_admin
from app.models.models import TaskAllocation, AIReport

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def summary(db: Session = Depends(get_db), user=Depends(require_admin)):
    nodes = db.query(EdgeNode).all()
    latest = db.query(NetworkMetric).order_by(desc(NetworkMetric.created_at)).first()
    allocations = db.query(TaskAllocation).all()
    node_counts = {}
    for allocation in allocations:
        if allocation.node_id:
            node = db.get(EdgeNode, allocation.node_id)
            if node:
                node_counts[node.name] = node_counts.get(node.name, 0) + 1
    return {
        "total_nodes": len(nodes),
        "online_nodes": sum(n.status == "Online" and n.enabled for n in nodes),
        "offline_nodes": sum(n.status != "Online" or not n.enabled for n in nodes),
        "average_latency": latest.average_latency if latest else 0,
        "processed_tasks": db.query(Task).count(),
        "allocated_tasks": db.query(TaskAllocation).filter(TaskAllocation.status == "ASSIGNED").count(),
        "successful_allocations": db.query(Task).filter(Task.status.in_(["ASSIGNED", "PROCESSING", "COMPLETED"])).count(),
        "waiting_tasks": db.query(Task).filter(Task.status == "WAITING").count(),
        "failed_allocations": db.query(TaskAllocation).filter(TaskAllocation.status == "FAILED").count()
                             + db.query(Task).filter(Task.status == "FAILED").count(),
        "frequent_nodes": sorted(node_counts.items(), key=lambda item: item[1], reverse=True)[:5],
        "network_throughput": (latest.incoming_traffic + latest.outgoing_traffic) if latest else 0,
        "active_alerts": db.query(SecurityEvent).filter(SecurityEvent.status == "Open").count(),
        "average_cpu": round(sum(n.cpu_utilization for n in nodes) / len(nodes), 2) if nodes else 0,
        "average_memory": round(sum(n.memory_utilization for n in nodes) / len(nodes), 2) if nodes else 0,
        "simulated": True,
    }


@router.get("/analytics")
def analytics(db: Session = Depends(get_db), user=Depends(require_admin)):
    metrics = db.query(NetworkMetric).order_by(desc(NetworkMetric.created_at)).limit(24).all()
    nodes = db.query(EdgeNode).all()
    allocations = db.query(TaskAllocation).order_by(desc(TaskAllocation.created_at)).limit(20).all()
    return {
        "traffic": [{"time": m.created_at.isoformat(), "incoming": m.incoming_traffic,
                     "outgoing": m.outgoing_traffic} for m in reversed(metrics)],
        "latency_by_node": [{"name": n.name, "latency": n.latency_ms} for n in nodes],
        "allocations": [{"id": a.id, "score": a.score, "latency": a.estimated_latency,
                         "status": a.status, "time": a.created_at.isoformat()} for a in reversed(allocations)],
    }


@router.get("/user-summary")
def user_summary(db: Session = Depends(get_db), user=Depends(get_current_user)):
    own_tasks = db.query(Task).filter(Task.created_by == user.id)
    own_allocations = db.query(TaskAllocation).join(Task, TaskAllocation.task_id == Task.id).filter(Task.created_by == user.id)
    latest = db.query(NetworkMetric).order_by(desc(NetworkMetric.created_at)).first()
    own_reports = db.query(AIReport).filter(AIReport.created_by == user.id)
    return {
        "submitted_tasks": own_tasks.count(),
        "allocated_tasks": own_tasks.filter(Task.status.in_(["ASSIGNED", "PROCESSING", "COMPLETED"])).count(),
        "processing_tasks": own_tasks.filter(Task.status == "PROCESSING").count(),
        "completed_tasks": own_tasks.filter(Task.status == "COMPLETED").count(),
        "waiting_tasks": own_tasks.filter(Task.status == "WAITING").count(),
        "pending_tasks": own_tasks.filter(Task.status.in_(["PENDING", "Pending"])).count(),
        "own_reports": own_reports.count(),
        "average_latency": latest.average_latency if latest else 0,
        "packet_loss": latest.packet_loss if latest else 0,
        "simulated": True,
    }

