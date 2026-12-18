from fastapi.testclient import TestClient
from app.main import app


def login(client: TestClient, email: str, password: str):
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_admin_and_user_permissions():
    with TestClient(app) as client:
        admin = login(client, "admin@mec.example.com", "Admin@123!")
        user = login(client, "user@mec.example.com", "User@123!")

        assert client.get("/api/dashboard/summary", headers=admin).status_code == 200
        assert client.get("/api/dashboard/summary", headers=user).status_code == 403
        assert client.get("/api/dashboard/user-summary", headers=user).status_code == 200

        submitted = client.post("/api/tasks", headers=user, json={
            "title": "User submitted task",
            "task_type": "compute",
            "priority": 2,
            "required_cpu": 10,
            "required_memory": 10,
            "required_bandwidth": 100,
        })
        assert submitted.status_code == 201
        assert submitted.json()["task"]["status"] in ("ASSIGNED", "WAITING")
        task_id = submitted.json()["task"]["id"]
        priority = client.patch(f"/api/tasks/{task_id}/priority", headers=user, json={"priority": 5})
        assert priority.status_code == 200
        assert priority.json()["priority"] == 5

        allocate = client.post("/api/tasks/1/allocate", headers=user)
        assert allocate.status_code == 403

        created = client.post("/api/auth/users", headers=admin, json={
            "name": "Created Admin",
            "email": "created.admin@example.com",
            "password": "Created@123!",
            "role": "admin",
        })
        assert created.status_code == 201
        created_id = created.json()["id"]

        assert client.post("/api/auth/users", headers=user, json={
            "name": "Unauthorized Admin",
            "email": "unauthorized.admin@example.com",
            "password": "Unauthorized@123!",
            "role": "admin",
        }).status_code == 403

        inactive = client.patch(f"/api/auth/users/{created_id}", headers=admin,
                                json={"is_active": False})
        assert inactive.status_code == 200
        assert inactive.json()["is_active"] is False

        active = client.patch(f"/api/auth/users/{created_id}", headers=admin,
                              json={"is_active": True})
        assert active.status_code == 200
        assert active.json()["is_active"] is True

        deleted = client.delete(f"/api/auth/users/{created_id}", headers=admin)
        assert deleted.status_code == 204
