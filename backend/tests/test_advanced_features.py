from fastapi.testclient import TestClient
from app.main import app
from app.database.database import Base, engine, SessionLocal
from app.models.models import EdgeNode, Task, TaskAllocation, FailoverEvent, SimulationExperiment
from app.services.failover import failover_for_node
from app.services.experiments import benchmark, run_simulation

Base.metadata.create_all(engine)


def login(client, email, password):
    response=client.post("/api/auth/login",json={"email":email,"password":password})
    assert response.status_code==200
    return {"Authorization":f"Bearer {response.json()['access_token']}"}


def test_failover_reassigns_task():
    db=SessionLocal()
    db.query(TaskAllocation).delete()
    db.query(FailoverEvent).delete()
    db.query(Task).delete()
    db.query(EdgeNode).delete()
    db.commit()
    failed=EdgeNode(name="Failover-Test-Failed",ip_address="10.1.1.1",location="Test",
                    cpu_capacity=8,memory_capacity_mb=16384,cpu_utilization=20,memory_utilization=20,
                    bandwidth_mbps=1000,latency_ms=10,status="Offline",enabled=False)
    replacement=EdgeNode(name="Failover-Test-Replacement",ip_address="10.1.1.2",location="Test",
                         cpu_capacity=16,memory_capacity_mb=32768,cpu_utilization=20,memory_utilization=20,
                         bandwidth_mbps=1000,latency_ms=12,status="Online",enabled=True)
    db.add_all([failed,replacement]); db.commit()
    task=Task(title="Failover task",task_type="compute",priority=2,required_cpu=2,
              required_memory=1024,required_memory_mb=1024,required_bandwidth=50,
              max_latency_ms=100,task_size_mb=100,status="ASSIGNED",created_by=1)
    db.add(task); db.commit()
    db.add(TaskAllocation(task_id=task.id,user_id=1,node_id=failed.id,score=80,
                          estimated_latency=10,reason="Initial",status="ASSIGNED")); db.commit()
    events=failover_for_node(db,failed,"Node went offline")
    db.refresh(task)
    assert task.status=="ASSIGNED"
    assert len(events)==1
    assert events[0].replacement_node_id==replacement.id
    db.query(TaskAllocation).filter(TaskAllocation.task_id==task.id).delete()
    db.query(FailoverEvent).filter(FailoverEvent.task_id==task.id).delete()
    db.query(Task).filter(Task.id==task.id).delete()
    db.query(EdgeNode).filter(EdgeNode.id.in_([failed.id,replacement.id])).delete()
    db.commit()
    db.add_all([
        EdgeNode(name="MEC-North-01", ip_address="10.10.1.11", location="North Zone", cpu_capacity=8,
                 memory_capacity_mb=16384, cpu_utilization=42, memory_utilization=38,
                 bandwidth_mbps=1000, latency_ms=12, status="Online", enabled=True,
                 latitude=28.6139, longitude=77.2090),
        EdgeNode(name="MEC-Central-01", ip_address="10.10.2.11", location="Central Zone", cpu_capacity=12,
                 memory_capacity_mb=32768, cpu_utilization=58, memory_utilization=51,
                 bandwidth_mbps=850, latency_ms=18, status="Online", enabled=True,
                 latitude=23.0225, longitude=72.5714),
        EdgeNode(name="MEC-South-01", ip_address="10.10.3.11", location="South Zone", cpu_capacity=8,
                 memory_capacity_mb=16384, cpu_utilization=71, memory_utilization=64,
                 bandwidth_mbps=700, latency_ms=24, status="Online", enabled=True,
                 latitude=13.0827, longitude=80.2707),
    ])
    db.commit()
    db.close()


def test_failover_waits_without_replacement():
    db=SessionLocal()
    db.query(TaskAllocation).delete()
    db.query(FailoverEvent).delete()
    db.query(Task).delete()
    db.query(EdgeNode).delete()
    db.commit()
    failed=EdgeNode(name="Failover-No-Replacement",ip_address="10.2.1.1",location="Test",
                    cpu_capacity=8,memory_capacity_mb=16384,cpu_utilization=20,memory_utilization=20,
                    bandwidth_mbps=1000,latency_ms=10,status="Offline",enabled=False)
    db.add(failed); db.commit()
    task=Task(title="No replacement",task_type="compute",priority=2,required_cpu=100,
              required_memory=1024,required_memory_mb=32768,required_bandwidth=500,
              max_latency_ms=20,task_size_mb=100,status="ASSIGNED",created_by=1)
    db.add(task); db.commit()
    db.add(TaskAllocation(task_id=task.id,user_id=1,node_id=failed.id,score=80,
                          estimated_latency=10,reason="Initial",status="ASSIGNED")); db.commit()
    events=failover_for_node(db,failed,"Node exceeded limits")
    db.refresh(task)
    assert task.status=="WAITING"
    assert events[0].replacement_node_id is None
    db.query(TaskAllocation).filter(TaskAllocation.task_id==task.id).delete()
    db.query(FailoverEvent).filter(FailoverEvent.task_id==task.id).delete()
    db.query(Task).filter(Task.id==task.id).delete()
    db.query(EdgeNode).filter(EdgeNode.id==failed.id).delete()
    db.commit()
    db.add_all([
        EdgeNode(name="MEC-North-01", ip_address="10.10.1.11", location="North Zone", cpu_capacity=8,
                 memory_capacity_mb=16384, cpu_utilization=42, memory_utilization=38,
                 bandwidth_mbps=1000, latency_ms=12, status="Online", enabled=True,
                 latitude=28.6139, longitude=77.2090),
        EdgeNode(name="MEC-Central-01", ip_address="10.10.2.11", location="Central Zone", cpu_capacity=12,
                 memory_capacity_mb=32768, cpu_utilization=58, memory_utilization=51,
                 bandwidth_mbps=850, latency_ms=18, status="Online", enabled=True,
                 latitude=23.0225, longitude=72.5714),
        EdgeNode(name="MEC-South-01", ip_address="10.10.3.11", location="South Zone", cpu_capacity=8,
                 memory_capacity_mb=16384, cpu_utilization=71, memory_utilization=64,
                 bandwidth_mbps=700, latency_ms=24, status="Online", enabled=True,
                 latitude=13.0827, longitude=80.2707),
    ])
    db.commit()
    db.close()


def test_simulation_is_isolated_and_resettable():
    config={"node_count":3,"task_count":20,"cpu_utilization":50,"memory_utilization":50,
            "network_latency_ms":20,"bandwidth_mbps":1000,"traffic_intensity":1,
            "simulation_duration":30,"failed_node_ids":[],"add_node":False,"scenario":"node_failure"}
    result=run_simulation(config)
    assert result["allocated_tasks"]+result["waiting_tasks"]==20
    assert result["average_latency"]>=0


def test_benchmark_reproducible_and_fair():
    config={"task_count":30,"node_count":5,"seed":123}
    first=benchmark(config)
    second=benchmark(config)
    assert first==second
    assert set(first["strategies"])=={"random","nearest","multi_factor"}
    for value in first["strategies"].values():
        assert value["successful_allocations"]+value["waiting_tasks"]+value["failed_allocations"]<=30


def test_simulator_scenarios_apply_their_configured_effects():
    base = {
        "node_count": 4,
        "task_count": 30,
        "cpu_utilization": 50,
        "memory_utilization": 50,
        "network_latency_ms": 20,
        "bandwidth_mbps": 1000,
        "traffic_intensity": 1,
        "simulation_duration": 30,
        "failed_node_ids": [],
        "add_node": False,
    }
    normal = run_simulation({**base, "scenario": "node_failure"})
    high_cpu = run_simulation({**base, "scenario": "high_cpu"})
    memory_overload = run_simulation({**base, "scenario": "memory_overload"})
    congestion = run_simulation({**base, "scenario": "network_congestion"})
    traffic = run_simulation({**base, "scenario": "increased_traffic"})
    added_node = run_simulation({**base, "scenario": "add_node"})
    multiple_failures = run_simulation({**base, "scenario": "multiple_failures"})

    assert high_cpu["modified"]["cpu_utilization"] >= 95
    assert memory_overload["modified"]["memory_utilization"] >= 95
    assert congestion["modified"]["latency_ms"] > congestion["initial"]["latency_ms"]
    assert traffic["modified"]["bandwidth_mbps"] < normal["modified"]["bandwidth_mbps"]
    assert added_node["modified"]["node_count"] == base["node_count"] + 1
    assert multiple_failures["allocated_tasks"] <= normal["allocated_tasks"]


def test_admin_advanced_permissions():
    with TestClient(app) as client:
        admin=login(client,"admin@mec.example.com","Admin@123!")
        user=login(client,"user@mec.example.com","User@123!")
        assert client.post("/api/simulator/start",headers=user,json={"scenario":"node_failure"}).status_code==403
        assert client.post("/api/benchmark/run",headers=user,json={"task_count":10,"node_count":3,"seed":42}).status_code==403
        assert client.get("/api/failover/statistics",headers=admin).status_code==200
        assert client.get("/api/failover/statistics",headers=user).status_code==200


def test_simulation_experiments_complete_and_reset_truthfully():
    with TestClient(app) as client:
        admin=login(client,"admin@mec.example.com","Admin@123!")
        experiment_id=None
        try:
            response=client.post("/api/simulator/start",headers=admin,json={
                "name":"Test simulator lifecycle",
                "scenario":"add_node",
                "node_count":2,
                "task_count":3,
            })
            assert response.status_code==200
            experiment=response.json()
            experiment_id=experiment["id"]
            assert experiment["status"]=="COMPLETED"
            assert client.post(f"/api/simulator/{experiment_id}/pause",headers=admin).status_code==409
            reset=client.post(f"/api/simulator/{experiment_id}/reset",headers=admin)
            assert reset.status_code==200
            assert reset.json()["status"]=="COMPLETED"
        finally:
            if experiment_id is not None:
                db=SessionLocal()
                db.query(SimulationExperiment).filter(SimulationExperiment.id==experiment_id).delete()
                db.commit()
                db.close()
