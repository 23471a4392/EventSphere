"""Tests for customer booking reschedule workflow and availability conflict checks."""

from datetime import date, timedelta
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


def test_reschedule_booking_moves_date_and_prevents_conflicts(client: TestClient):
    cust_headers = _login(client, "customer@eventsphere.com", "Customer@123")
    vendor_headers = _login(client, "atelier.lumiere@eventsphere.com", "Vendor@123")

    bookings_res = client.get("/api/bookings/my", headers=cust_headers)
    assert bookings_res.status_code == 200
    bookings = bookings_res.json()
    active = next(b for b in bookings if b["status"] in ("Requested", "Confirmed", "Quotation Sent"))

    future_d1 = (date.today() + timedelta(days=95)).isoformat()
    res = client.patch(
        f"/api/bookings/{active['id']}/reschedule",
        json={"new_event_date": future_d1, "reason": "Venue shift to Saturday evening"},
        headers=cust_headers,
    )
    assert res.status_code == 200
    updated = res.json()
    assert updated["event_date"] == future_d1
    assert any("Rescheduled" in h["note"] for h in updated["status_history"])

    # Past date should be rejected
    past_d = (date.today() - timedelta(days=3)).isoformat()
    bad_past = client.patch(
        f"/api/bookings/{active['id']}/reschedule",
        json={"new_event_date": past_d},
        headers=cust_headers,
    )
    assert bad_past.status_code == 400

    # Same date should be rejected
    bad_same = client.patch(
        f"/api/bookings/{active['id']}/reschedule",
        json={"new_event_date": future_d1},
        headers=cust_headers,
    )
    assert bad_same.status_code == 400

    # Blocked date for the same vendor should be rejected with conflict
    blocked_day = (date.today() + timedelta(days=110)).isoformat()
    block_res = client.post(
        "/api/vendors/me/availability",
        json={"date": blocked_day, "status": "blocked", "note": "Private event"},
        headers=vendor_headers,
    )
    assert block_res.status_code in (200, 201)

    if active["vendor_id"] == block_res.json()["vendor_id"]:
        conflict = client.patch(
            f"/api/bookings/{active['id']}/reschedule",
            json={"new_event_date": blocked_day},
            headers=cust_headers,
        )
        assert conflict.status_code == 409
