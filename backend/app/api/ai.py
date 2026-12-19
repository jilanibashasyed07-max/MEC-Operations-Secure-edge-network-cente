import json
from functools import lru_cache
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.database import get_db
from app.core.config import settings
from app.models.models import EdgeNode, NetworkMetric, SecurityEvent, AIReport
from app.schemas.schemas import AIRequest
from app.api.auth import get_current_user, require_admin

router = APIRouter(prefix="/api/ai", tags=["ai"])


def context_snapshot(db: Session) -> dict:
    latest = db.query(NetworkMetric).order_by(NetworkMetric.created_at.desc()).first()
    nodes = db.query(EdgeNode).limit(50).all()
    return {
        "simulated": True,
        "nodes": [{"name": n.name, "status": n.status, "cpu": n.cpu_utilization,
                   "memory": n.memory_utilization, "latency_ms": n.latency_ms} for n in nodes],
        "metrics": None if not latest else {
            "incoming": latest.incoming_traffic, "outgoing": latest.outgoing_traffic,
            "latency": latest.average_latency, "packet_loss": latest.packet_loss,
        },
        "open_alerts": db.query(SecurityEvent).filter(SecurityEvent.status == "Open").count(),
    }


@lru_cache(maxsize=128)
def _generate_gemini(prompt: str, context_json: str) -> str:
    from google import genai
    from google.genai import types

    client = genai.Client(api_key=settings.gemini_api_key)
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=f"Simulated system metrics: {context_json}\n\nUser request: {prompt}\n"
                 "Give concise recommendations only. Do not claim actions were performed.",
        config=types.GenerateContentConfig(max_output_tokens=512),
    )
    return (response.text or "").strip()[:4000]


def gemini_response(prompt: str, context: dict) -> str:
    if not settings.gemini_api_key:
        return "Gemini is not configured. Add GEMINI_API_KEY to backend/.env. The system remains available and all deterministic network operations continue normally."
    try:
        context_json = json.dumps(context, sort_keys=True, separators=(",", ":"), default=str)
        return _generate_gemini(prompt.strip()[:2000], context_json)
    except Exception as exc:
        return f"Gemini is temporarily unavailable: {type(exc).__name__}. No network action was performed."


@router.post("/chat")
def chat(payload: AIRequest, db: Session = Depends(get_db), user=Depends(get_current_user)):
    return {"response": gemini_response(payload.prompt, context_snapshot(db)), "simulated": True}


@router.post("/analyze")
def analyze(payload: AIRequest, db: Session = Depends(get_db), user=Depends(require_admin)):
    prompt = payload.prompt or "Analyze current network health and recommend optimizations."
    return {"response": gemini_response(prompt, context_snapshot(db)), "simulated": True}


@router.post("/report")
def report(payload: AIRequest, db: Session = Depends(get_db), user=Depends(get_current_user)):
    content = gemini_response(payload.prompt or "Generate a concise simulated network operations report.", context_snapshot(db))
    saved = AIReport(report_type=payload.report_type, content=content, created_by=user.id)
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return saved
