from app.database.database import Base, engine, SessionLocal
from app.models.models import EdgeNode, Task
from app.services.allocation import allocate_task


def test_allocation_prefers_suitable_node():
    Base.metadata.create_all(engine)
    db = SessionLocal()
    db.query(EdgeNode).delete()
    db.query(Task).delete()
    db.commit()
    slow = EdgeNode(name="Slow-Test", ip_address="10.0.0.1", location="Test",
                    cpu_utilization=80, memory_utilization=80, bandwidth_mbps=500,
                    latency_ms=40, processing_capacity=50)
    fast = EdgeNode(name="Fast-Test", ip_address="10.0.0.2", location="Test",
                    cpu_utilization=20, memory_utilization=20, bandwidth_mbps=1000,
                    latency_ms=10, processing_capacity=100)
    db.add_all([slow, fast])
    task = Task(title="Test", task_type="compute", priority=2, required_cpu=10,
                required_memory=10, required_bandwidth=100, status="Pending")
    db.add(task)
    db.commit()
    result = allocate_task(db, task)
    assert result.status == "Allocated"
    assert result.node_id == fast.id
    db.close()
