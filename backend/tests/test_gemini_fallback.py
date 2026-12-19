from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database.database import Base
from app.api.ai import gemini_response


def test_gemini_fallback(monkeypatch):
    from app.core import config
    monkeypatch.setattr(config.settings, "gemini_api_key", "")
    response = gemini_response("Analyze health", {"simulated": True})
    assert "not configured" in response


def test_gemini_reuses_identical_prompt_and_context(monkeypatch):
    from google import genai
    from google.genai import types
    from app.api import ai
    from app.core import config

    calls = []

    class Models:
        def generate_content(self, **kwargs):
            calls.append(kwargs)
            return type("Response", (), {"text": "Cached recommendation"})()

    client = type("Client", (), {"models": Models()})()
    monkeypatch.setattr(config.settings, "gemini_api_key", "test-key")
    monkeypatch.setattr(genai, "Client", lambda api_key: client)
    monkeypatch.setattr(types, "GenerateContentConfig", lambda **kwargs: kwargs)
    ai._generate_gemini.cache_clear()
    try:
        context = {"simulated": True}
        assert gemini_response("Analyze health", context) == "Cached recommendation"
        assert gemini_response("Analyze health", context) == "Cached recommendation"
        assert len(calls) == 1
        assert calls[0]["config"] == {"max_output_tokens": 512}
    finally:
        ai._generate_gemini.cache_clear()
