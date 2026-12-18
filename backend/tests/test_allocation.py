from app.database.database import Base, engine, SessionLocal
from app.models.models import EdgeNode, Task, TaskAllocation
from app.services.allocation import allocate_task


def test_allocation_prefers_suitable_node():
    Base.metadata.create_all(engine)
    db = SessionLocal()
    db.query(EdgeNode).delete()
    db.query(TaskAllocation).delete()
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
    assert result.status == "ASSIGNED"
    assert result.node_id == fast.id
    db.query(EdgeNode).delete()
    db.commit()
    db.add_all([
        EdgeNode(name="MEC-North-01", ip_address="10.10.1.11", location="North Zone",
                 cpu_capacity=8, memory_capacity_mb=16384, cpu_utilization=42,
                 memory_utilization=38, bandwidth_mbps=1000, latency_ms=12,
                 latitude=28.6139, longitude=77.2090),
        EdgeNode(name="MEC-Central-01", ip_address="10.10.2.11", location="Central Zone",
                 cpu_capacity=12, memory_capacity_mb=32768, cpu_utilization=58,
                 memory_utilization=51, bandwidth_mbps=850, latency_ms=18,
                 latitude=23.0225, longitude=72.5714),
        EdgeNode(name="MEC-South-01", ip_address="10.10.3.11", location="South Zone",
                 cpu_capacity=8, memory_capacity_mb=16384, cpu_utilization=71,
                 memory_utilization=64, bandwidth_mbps=700, latency_ms=24,
                 latitude=13.0827, longitude=80.2707),
    ])
    db.commit()
    db.close()


def test_allocation_waits_when_no_node_is_suitable():
    Base.metadata.create_all(engine)
    db = SessionLocal()
    db.query(EdgeNode).delete()
    db.query(TaskAllocation).delete()
    db.query(Task).delete()
    db.commit()
    offline = EdgeNode(name="Offline-Test", ip_address="10.0.0.3", location="Test",
                       cpu_capacity=16, memory_capacity_mb=32768, cpu_utilization=20,
                       memory_utilization=20, bandwidth_mbps=1000, latency_ms=10,
                       status="Offline", enabled=True)
    overloaded = EdgeNode(name="Overloaded-Test", ip_address="10.0.0.4", location="Test",
                          cpu_capacity=8, memory_capacity_mb=4096, cpu_utilization=95,
                          memory_utilization=95, bandwidth_mbps=100, latency_ms=20,
                          status="Online", enabled=True)
    db.add_all([offline, overloaded])
    task = Task(title="Impossible", task_type="compute", priority=3,
                required_cpu=8, required_memory=100, required_memory_mb=8192,
                required_bandwidth=500, max_latency_ms=30, task_size_mb=100,
                status="PENDING", created_by=1)
    db.add(task)
    db.commit()
    result = allocate_task(db, task)
    db.refresh(task)
    assert result.status == "WAITING"
    assert task.status == "WAITING"
    assert "offline" in result.reason.lower() or "insufficient" in result.reason.lower()
    db.query(EdgeNode).delete()
    db.commit()
    db.add_all([
        EdgeNode(name="MEC-North-01", ip_address="10.10.1.11", location="North Zone",
                 cpu_capacity=8, memory_capacity_mb=16384, cpu_utilization=42,
                 memory_utilization=38, bandwidth_mbps=1000, latency_ms=12,
                 latitude=28.6139, longitude=77.2090),
        EdgeNode(name="MEC-Central-01", ip_address="10.10.2.11", location="Central Zone",
                 cpu_capacity=12, memory_capacity_mb=32768, cpu_utilization=58,
                 memory_utilization=51, bandwidth_mbps=850, latency_ms=18,
                 latitude=23.0225, longitude=72.5714),
        EdgeNode(name="MEC-South-01", ip_address="10.10.3.11", location="South Zone",
                 cpu_capacity=8, memory_capacity_mb=16384, cpu_utilization=71,
                 memory_utilization=64, bandwidth_mbps=700, latency_ms=24,
                 latitude=13.0827, longitude=80.2707),
    ])
    db.commit()
    db.close()
