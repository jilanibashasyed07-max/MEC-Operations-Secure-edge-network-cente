import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database.database import engine, Base, SessionLocal
from app.models import models
from app.core.config import settings
from app.api.auth import router as auth_router
from app.api.nodes import router as nodes_router
from app.api.tasks import router as tasks_router
from app.api.monitoring import router as monitoring_router
from app.api.security import router as security_router
from app.api.dashboard import router as dashboard_router
from app.api.reports import router as reports_router
from app.api.ai import router as ai_router
from app.api.admin import router as admin_router
from app.api.failover import router as failover_router
from app.api.advanced import router as advanced_router
from app.services.simulation import simulation_loop
from app.services.admin_provisioning import provision_admin_from_environment

clients: set[WebSocket] = set()


async def broadcast(payload):
    stale = []
    for client in list(clients):
        try:
            await client.send_json(payload)
        except Exception:
            stale.append(client)
    for client in stale:
        clients.discard(client)


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    if str(engine.url).startswith("sqlite"):
        with engine.begin() as connection:
            columns = connection.exec_driver_sql("PRAGMA table_info(security_events)").fetchall()
            if columns and not any(column[1] == "user_id" for column in columns):
                connection.exec_driver_sql(
                    "ALTER TABLE security_events ADD COLUMN user_id INTEGER"
                )
            migrations = {
                "edge_nodes": [
                    ("cpu_capacity", "FLOAT NOT NULL DEFAULT 100"),
                    ("memory_capacity_mb", "FLOAT NOT NULL DEFAULT 32768"),
                    ("latitude", "FLOAT"),
                    ("longitude", "FLOAT"),
                ],
                "tasks": [
                    ("required_memory_mb", "FLOAT NOT NULL DEFAULT 0"),
                    ("max_latency_ms", "FLOAT NOT NULL DEFAULT 100"),
                    ("task_size_mb", "FLOAT NOT NULL DEFAULT 0"),
                    ("user_latitude", "FLOAT"),
                    ("user_longitude", "FLOAT"),
                ],
                "task_allocations": [
                    ("user_id", "INTEGER"),
                ],
            }
            for table, table_columns in migrations.items():
                existing = connection.exec_driver_sql(f"PRAGMA table_info({table})").fetchall()
                if existing:
                    names = {column[1] for column in existing}
                    for name, definition in table_columns:
                        if name not in names:
                            connection.exec_driver_sql(
                                f"ALTER TABLE {table} ADD COLUMN {name} {definition}"
                            )
    db = SessionLocal()
    try:
        provision_admin_from_environment(db)
    finally:
        db.close()
    task = asyncio.create_task(simulation_loop(broadcast))
    yield
    task.cancel()


app = FastAPI(title=settings.app_name, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(nodes_router)
app.include_router(tasks_router)
app.include_router(monitoring_router)
app.include_router(security_router)
app.include_router(dashboard_router)
app.include_router(reports_router)
app.include_router(ai_router)
app.include_router(admin_router)
app.include_router(failover_router)
app.include_router(advanced_router)


@app.get("/api/health")
def health():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "healthy", "simulated": True}


@app.websocket("/ws/monitoring")
async def monitoring(websocket: WebSocket):
    await websocket.accept()
    clients.add(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        clients.discard(websocket)
