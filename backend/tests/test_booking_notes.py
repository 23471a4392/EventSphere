"""Tests for POST /api/bookings/{booking_id}/notes coordination timeline notes."""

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


def test_add_booking_coordination_note_and_permissions(client: TestClient):
    vendor_headers = _login(client, "atelier.lumiere@eventsphere.com", "Vendor@123")
    cust_headers = _login(client, "customer@eventsphere.com", "Customer@123")

    vendor_bookings = client.get("/api/bookings/vendor", headers=vendor_headers).json()
    assert len(vendor_bookings) >= 1
    booking_id = vendor_bookings[0]["id"]
    initial_len = len(vendor_bookings[0]["status_history"])

    res = client.post(
        f"/api/bookings/{booking_id}/notes",
        json={"note": "Load-in starts at 06:30 AM at Gate B"},
        headers=vendor_headers,
    )
    assert res.status_code == 200
    body = res.json()
    assert len(body["status_history"]) == initial_len + 1
    assert body["status_history"][-1]["note"] == "Load-in starts at 06:30 AM at Gate B"
    assert body["status_history"][-1]["actor_role"] == "vendor"

    # Non-existent booking returns 404
    assert client.post("/api/bookings/999999/notes", json={"note": "Missing"}, headers=cust_headers).status_code == 404
