"""Tests for Event Guest List & RSVP Tracker CRUD, CSV export, and permissions."""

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


def test_event_guest_list_rsvp_and_csv_export(client: TestClient):
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    assert c_login.status_code == 200
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}

    plans = client.get("/api/events", headers=c_headers).json()
    assert len(plans) >= 1
    plan = plans[0]
    assert plan["attending_guests_count"] >= 2
    assert len(plan["guests"]) >= 3

    added = client.post(
        f"/api/events/{plan['id']}/guests",
        headers=c_headers,
        json={
            "full_name": "Tara Malhotra",
            "email": "tara@example.com",
            "party_size": 3,
            "rsvp_status": "pending",
            "dietary_note": "No nuts",
            "table_label": "VIP Courtyard 2",
        },
    )
    assert added.status_code == 201
    guest_id = added.json()["id"]

    updated = client.patch(
        f"/api/events/{plan['id']}/guests/{guest_id}",
        headers=c_headers,
        json={"rsvp_status": "attending"},
    )
    assert updated.status_code == 200
    assert updated.json()["rsvp_status"] == "attending"

    refreshed_plan = next(p for p in client.get("/api/events", headers=c_headers).json() if p["id"] == plan["id"])
    assert refreshed_plan["attending_guests_count"] == plan["attending_guests_count"] + 3

    csv_res = client.get(f"/api/events/{plan['id']}/guests/export", headers=c_headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "Tara Malhotra" in csv_res.text

    assert client.delete(f"/api/events/{plan['id']}/guests/{guest_id}", headers=c_headers).status_code == 200
