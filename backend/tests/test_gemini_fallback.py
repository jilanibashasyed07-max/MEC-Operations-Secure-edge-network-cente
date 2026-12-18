from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database.database import Base
from app.api.ai import gemini_response


def test_gemini_fallback(monkeypatch):
    from app.core import config
    monkeypatch.setattr(config.settings, "gemini_api_key", "")
    response = gemini_response("Analyze health", {"simulated": True})
    assert "not configured" in response
