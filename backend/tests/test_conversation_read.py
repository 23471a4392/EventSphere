"""Tests for POST /api/conversations/{conversation_id}/read endpoint."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.main import app
from app.services.seed import seed_database


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def set_pragma(dbapi_connection, _):
        cur = dbapi_connection.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    seed_database(db)
    db.close()

    def override_get_db():
        s = TestingSessionLocal()
        try:
            yield s
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as tc:
        yield tc
    app.dependency_overrides.clear()


def _login(client: TestClient, email: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_conversation_mark_read_sync_and_access_control(client: TestClient):
    cust_headers = _login(client, "customer@eventsphere.com", "Customer@123")
    vendor_headers = _login(client, "atelier.lumiere@eventsphere.com", "Vendor@123")

    vendors_res = client.get("/api/vendors?limit=5")
    atelier = next(v for v in vendors_res.json()["items"] if "Atelier" in v["business_name"])

    conv_res = client.post(
        "/api/conversations",
        json={
            "vendor_id": atelier["id"],
            "subject": "Live Timeline Inquiry",
            "initial_message": "Can we discuss the morning itinerary?",
        },
        headers=cust_headers,
    )
    assert conv_res.status_code == 201
    conv_id = conv_res.json()["id"]

    # Vendor sees unread message
    vendor_convs = client.get("/api/conversations", headers=vendor_headers).json()
    target = next(c for c in vendor_convs if c["id"] == conv_id)
    assert target["unread_count"] >= 1

    # Sync read status explicitly
    read_res = client.post(f"/api/conversations/{conv_id}/read", headers=vendor_headers)
    assert read_res.status_code == 200
    assert read_res.json()["conversation_id"] == conv_id
    assert read_res.json()["marked_read"] >= 1

    vendor_convs_after = client.get("/api/conversations", headers=vendor_headers).json()
    target_after = next(c for c in vendor_convs_after if c["id"] == conv_id)
    assert target_after["unread_count"] == 0

    # Non-existent conversation returns 404
    assert client.post("/api/conversations/999999/read", headers=vendor_headers).status_code == 404
