from fastapi.testclient import TestClient

from app.database.database import SessionLocal
from app.main import app
from app.models.models import AuditLog, BlockedIP, SecurityEvent, SecurityEventReceipt


def login(client: TestClient, email: str, password: str):
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_settings_are_role_protected_and_configuration_is_applied():
    with TestClient(app) as client:
        admin = login(client, "admin@mec.example.com", "Admin@123!")
        user = login(client, "user@mec.example.com", "User@123!")
        original = client.get("/api/admin/configuration", headers=admin).json()
        updated = {
            **original,
            "registration_enabled": False,
            "access_token_minutes": 75,
            "latency_warning_ms": 42.5,
            "packet_loss_warning_percent": 1.5,
            "password_min_length": 10,
        }
        try:
            response = client.put("/api/admin/configuration", headers=admin, json=updated)
            assert response.status_code == 200
            assert response.json() == updated
            assert client.get("/api/admin/configuration", headers=user).status_code == 403
            assert client.put("/api/admin/configuration", headers=user, json=updated).status_code == 403
            assert client.post("/api/auth/register", json={
                "name": "Registration Disabled",
                "email": "registration-disabled@example.com",
                "password": "Registration@123!",
            }).status_code == 403
        finally:
            restored = client.put("/api/admin/configuration", headers=admin, json=original)
            assert restored.status_code == 200


def test_preferences_persist_and_only_change_for_the_current_user():
    with TestClient(app) as client:
        admin = login(client, "admin@mec.example.com", "Admin@123!")
        user = login(client, "user@mec.example.com", "User@123!")
        original = client.get("/api/auth/preferences", headers=user).json()
        updated = {
            "notifications_enabled": False,
            "security_alerts": False,
            "appearance": "high-contrast",
            "compact_layout": True,
        }
        try:
            response = client.put("/api/auth/preferences", headers=user, json=updated)
            assert response.status_code == 200
            assert {key: response.json()[key] for key in updated} == updated
            assert client.get("/api/auth/preferences", headers=user).json()["compact_layout"] is True
            assert client.get("/api/security/events", headers=user).json() == []
            assert client.get("/api/auth/preferences", headers=admin).json()["user_id"] != response.json()["user_id"]
        finally:
            restored = client.put("/api/auth/preferences", headers=user, json=original)
            assert restored.status_code == 200


def test_notification_read_state_is_per_user():
    with TestClient(app) as client:
        admin = login(client, "admin@mec.example.com", "Admin@123!")
        user = login(client, "user@mec.example.com", "User@123!")
        client.put("/api/auth/preferences", headers=user, json={
            "notifications_enabled": True,
            "security_alerts": True,
        })
        db = SessionLocal()
        event = SecurityEvent(
            event_type="Test notification",
            severity="Low",
            source_ip="203.0.113.10",
            description="Isolated notification receipt test",
        )
        db.add(event)
        db.commit()
        event_id = event.id
        db.close()
        try:
            user_events = client.get("/api/security/events", headers=user).json()
            assert any(row["id"] == event_id and row["is_read"] is False for row in user_events)
            assert client.post(f"/api/security/events/{event_id}/read", headers=user).json()["is_read"] is True
            updated_user_events = client.get("/api/security/events", headers=user).json()
            assert any(row["id"] == event_id and row["is_read"] is True for row in updated_user_events)
            admin_events = client.get("/api/security/events", headers=admin).json()
            assert any(row["id"] == event_id and row["is_read"] is False for row in admin_events)
        finally:
            db = SessionLocal()
            db.query(SecurityEventReceipt).filter(SecurityEventReceipt.event_id == event_id).delete()
            db.query(SecurityEvent).filter(SecurityEvent.id == event_id).delete()
            db.commit()
            db.close()


def test_blocked_ip_controls_validate_and_require_admin():
    ip_address = "192.0.2.254"
    with TestClient(app) as client:
        admin = login(client, "admin@mec.example.com", "Admin@123!")
        user = login(client, "user@mec.example.com", "User@123!")
        assert client.get("/api/security/blocked", headers=user).status_code == 403
        assert client.post("/api/security/block-ip", headers=user, json={
            "ip_address": ip_address,
            "reason": "test",
        }).status_code == 403
        try:
            blocked = client.post("/api/security/block-ip", headers=admin, json={
                "ip_address": ip_address,
                "reason": "test",
            })
            assert blocked.status_code == 200
            assert any(row["ip_address"] == ip_address for row in client.get(
                "/api/security/blocked", headers=admin
            ).json())
            assert client.post("/api/security/unblock-ip", headers=admin, json={
                "ip_address": ip_address,
                "reason": "test",
            }).status_code == 200
            assert all(row["ip_address"] != ip_address for row in client.get(
                "/api/security/blocked", headers=admin
            ).json())
            assert client.post("/api/security/block-ip", headers=admin, json={
                "ip_address": "not-an-ip",
                "reason": "test",
            }).status_code == 422
        finally:
            db = SessionLocal()
            db.query(BlockedIP).filter(BlockedIP.ip_address == ip_address).delete()
            db.query(AuditLog).filter(AuditLog.details.contains(ip_address)).delete()
            db.commit()
            db.close()
