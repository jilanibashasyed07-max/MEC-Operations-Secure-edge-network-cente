import os
from app.database.database import engine, SessionLocal, Base
from app.models.models import User, EdgeNode, NetworkMetric, SecurityEvent
from app.core.security import hash_password

Base.metadata.create_all(engine)
if str(engine.url).startswith("sqlite"):
    with engine.begin() as connection:
        columns = connection.exec_driver_sql("PRAGMA table_info(security_events)").fetchall()
        if columns and not any(column[1] == "user_id" for column in columns):
            connection.exec_driver_sql("ALTER TABLE security_events ADD COLUMN user_id INTEGER")
db = SessionLocal()

if not db.query(User).filter(User.email == "admin@mec.example.com").first():
    db.add(User(name="Demo Administrator", email="admin@mec.example.com",
                password_hash=hash_password(os.getenv("SEED_ADMIN_PASSWORD", "Admin@123!")), role="admin"))
if not db.query(User).filter(User.email == "user@mec.example.com").first():
    db.add(User(name="Demo Operator", email="user@mec.example.com",
                password_hash=hash_password(os.getenv("SEED_USER_PASSWORD", "User@123!")), role="user"))

if db.query(EdgeNode).count() == 0:
    db.add_all([
        EdgeNode(name="MEC-North-01", ip_address="10.10.1.11", location="North Zone", cpu_utilization=42,
                 memory_utilization=38, bandwidth_mbps=1000, latency_ms=12, processing_capacity=92),
        EdgeNode(name="MEC-Central-01", ip_address="10.10.2.11", location="Central Zone", cpu_utilization=58,
                 memory_utilization=51, bandwidth_mbps=850, latency_ms=18, processing_capacity=110),
        EdgeNode(name="MEC-South-01", ip_address="10.10.3.11", location="South Zone", cpu_utilization=71,
                 memory_utilization=64, bandwidth_mbps=700, latency_ms=24, processing_capacity=80),
    ])

if db.query(NetworkMetric).count() == 0:
    db.add(NetworkMetric(incoming_traffic=420.5, outgoing_traffic=355.2, packets_processed=12540,
                         average_latency=18.2, packet_loss=0.31, bandwidth_usage=68.4,
                         active_connections=184, network_errors=3))

if db.query(SecurityEvent).count() == 0:
    db.add_all([
        SecurityEvent(event_type="Repeated failed login", severity="Medium", source_ip="192.0.2.44",
                      description="Six failed login attempts detected from a simulated source."),
        SecurityEvent(event_type="Unusual traffic", severity="High", source_ip="198.51.100.27",
                      description="Request frequency exceeded the configurable threshold."),
    ])

db.commit()
db.close()
print("Seed complete.")
