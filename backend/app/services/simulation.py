import asyncio
import random
from sqlalchemy import desc
from app.database.database import SessionLocal
from app.models.models import EdgeNode, NetworkMetric, SecurityEvent, Task
from app.services.allocation import allocate_task
from app.services.system_settings import get_admin_configuration


async def simulation_loop(broadcast):
    while True:
        db = SessionLocal()
        try:
            for task in db.query(Task).all():
                if task.status == "WAITING":
                    allocate_task(db, task)
                elif task.status == "ASSIGNED" and random.random() < 0.20:
                    task.status = "PROCESSING"
                elif task.status == "PROCESSING" and random.random() < 0.15:
                    task.status = "COMPLETED" if random.random() > 0.08 else "FAILED"
            db.commit()
            for node in db.query(EdgeNode).all():
                if not node.enabled:
                    node.status = "Offline"
                    continue
                node.cpu_utilization = round(max(8, min(96, node.cpu_utilization + random.uniform(-4, 4))), 2)
                node.memory_utilization = round(max(10, min(94, node.memory_utilization + random.uniform(-3, 3))), 2)
                node.latency_ms = round(max(5, min(80, node.latency_ms + random.uniform(-2, 2))), 2)
                node.status = "Busy" if node.cpu_utilization > 85 else "Online"

            latest = db.query(NetworkMetric).order_by(desc(NetworkMetric.created_at)).first()
            incoming = max(40, (latest.incoming_traffic if latest else 400) + random.uniform(-35, 40))
            outgoing = max(30, (latest.outgoing_traffic if latest else 350) + random.uniform(-30, 35))
            packet_loss = round(max(0, min(5, random.uniform(0.1, 1.2))), 3)
            metric = NetworkMetric(
                incoming_traffic=round(incoming, 2),
                outgoing_traffic=round(outgoing, 2),
                packets_processed=(latest.packets_processed if latest else 12000) + random.randint(80, 260),
                average_latency=round(sum(n.latency_ms for n in db.query(EdgeNode).all()) / max(db.query(EdgeNode).count(), 1), 2),
                packet_loss=packet_loss,
                bandwidth_usage=round(max(10, min(95, (incoming + outgoing) / 12)), 2),
                active_connections=random.randint(120, 260),
                network_errors=random.randint(0, 7),
            )
            db.add(metric)

            config = get_admin_configuration(db)
            latency_warning = metric.average_latency >= config["latency_warning_ms"]
            packet_loss_warning = metric.packet_loss >= config["packet_loss_warning_percent"]
            if random.random() < 0.12 or latency_warning or packet_loss_warning:
                threshold_exceeded = latency_warning or packet_loss_warning
                db.add(SecurityEvent(
                    event_type=(
                        "Network threshold exceeded"
                        if threshold_exceeded
                        else random.choice(["Excessive traffic", "Suspicious IP activity", "Abnormal request size"])
                    ),
                    severity="High" if threshold_exceeded else random.choice(["Low", "Medium"]),
                    source_ip=f"198.51.{random.randint(10, 99)}.{random.randint(10, 99)}",
                    description=(
                        f"Configured threshold exceeded: latency {metric.average_latency} ms "
                        f"(warning {config['latency_warning_ms']} ms), packet loss "
                        f"{metric.packet_loss}% (warning {config['packet_loss_warning_percent']}%)."
                        if threshold_exceeded
                        else "Rule engine detected a simulated suspicious pattern."
                    ),
                ))
            db.commit()
            await broadcast({
                "incoming_traffic": metric.incoming_traffic,
                "outgoing_traffic": metric.outgoing_traffic,
                "packets_processed": metric.packets_processed,
                "average_latency": metric.average_latency,
                "packet_loss": metric.packet_loss,
                "bandwidth_usage": metric.bandwidth_usage,
                "active_connections": metric.active_connections,
                "network_errors": metric.network_errors,
                "simulated": True,
            })
        finally:
            db.close()
        await asyncio.sleep(5)
