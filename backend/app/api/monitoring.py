import random
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.models.models import NetworkMetric
from app.api.auth import get_current_user

router = APIRouter(prefix="/api/monitoring", tags=["monitoring"])


@router.get("/metrics")
def metrics(db: Session = Depends(get_db), user=Depends(get_current_user)):
    metric = db.query(NetworkMetric).order_by(desc(NetworkMetric.created_at)).first()
    if not metric:
        return {"incoming_traffic": 0, "outgoing_traffic": 0, "packets_processed": 0,
                "average_latency": 0, "packet_loss": 0, "bandwidth_usage": 0,
                "active_connections": 0, "network_errors": 0, "simulated": True}
    return {"id": metric.id, "incoming_traffic": metric.incoming_traffic,
            "outgoing_traffic": metric.outgoing_traffic, "packets_processed": metric.packets_processed,
            "average_latency": metric.average_latency, "packet_loss": metric.packet_loss,
            "bandwidth_usage": metric.bandwidth_usage, "active_connections": metric.active_connections,
            "network_errors": metric.network_errors, "simulated": True}


@router.get("/history")
def history(limit: int = 30, db: Session = Depends(get_db), user=Depends(get_current_user)):
    rows = db.query(NetworkMetric).order_by(desc(NetworkMetric.created_at)).limit(min(limit, 200)).all()
    return [{"id": r.id, "incoming_traffic": r.incoming_traffic, "outgoing_traffic": r.outgoing_traffic,
             "packets_processed": r.packets_processed, "average_latency": r.average_latency,
             "packet_loss": r.packet_loss, "bandwidth_usage": r.bandwidth_usage,
             "active_connections": r.active_connections, "network_errors": r.network_errors,
             "created_at": r.created_at.isoformat()} for r in reversed(rows)]


clients: set[WebSocket] = set()


@router.websocket("/ws")
async def websocket_monitoring(websocket: WebSocket):
    await websocket.accept()
    clients.add(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        clients.discard(websocket)
