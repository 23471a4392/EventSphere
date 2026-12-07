"""State machine, conflict prevention, and capacity guard tests for bookings."""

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


def test_booking_past_date_capacity_conflict_and_cancellation_release(client: TestClient):
    cust_headers = _login(client, "customer@eventsphere.com", "Customer@123")
    vendor_headers = _login(client, "atelier.lumiere@eventsphere.com", "Vendor@123")
    vendor_profile = client.get("/api/vendors/me/profile", headers=vendor_headers).json()
    vid = vendor_profile["id"]

    # Past date rejected with 400
    past_res = client.post(
        "/api/bookings",
        json={
            "vendor_id": vid,
            "event_type": "Wedding",
            "event_date": (date.today() - timedelta(days=2)).isoformat(),
            "event_location": "Udaipur",
            "guest_count": 100,
            "budget": 90000,
        },
        headers=cust_headers,
    )
    assert past_res.status_code == 400

    # Exceeding max_capacity rejected with 400 when set
    if vendor_profile.get("max_capacity"):
        over_cap = client.post(
            "/api/bookings",
            json={
                "vendor_id": vid,
                "event_type": "Gala",
                "event_date": (date.today() + timedelta(days=90)).isoformat(),
                "event_location": "Udaipur",
                "guest_count": vendor_profile["max_capacity"] + 500,
                "budget": 100000,
            },
            headers=cust_headers,
        )
        assert over_cap.status_code == 400

    # Valid Requested booking blocks premature payment simulation (400)
    target_date = (date.today() + timedelta(days=95)).isoformat()
    create_res = client.post(
        "/api/bookings",
        json={
            "vendor_id": vid,
            "event_type": "Sangeet",
            "event_date": target_date,
            "event_location": "Udaipur",
            "guest_count": 100,
            "budget": 95000,
        },
        headers=cust_headers,
    )
    assert create_res.status_code == 201
    bid = create_res.json()["id"]

    assert (
        client.post(
            f"/api/bookings/{bid}/simulate-payment",
            json={"payment_type": "deposit_simulated"},
            headers=cust_headers,
        ).status_code
        == 400
    )

    # Confirm booking -> locks date (second booking on same date returns 409)
    assert (
        client.patch(
            f"/api/bookings/{bid}/status",
            json={"status": "Confirmed", "note": "Studio approved"},
            headers=vendor_headers,
        ).status_code
        == 200
    )
    conflict = client.post(
        "/api/bookings",
        json={
            "vendor_id": vid,
            "event_type": "Mehndi",
            "event_date": target_date,
            "event_location": "Udaipur",
            "guest_count": 80,
            "budget": 80000,
        },
        headers=cust_headers,
    )
    assert conflict.status_code == 409

    # Simulating deposit works once Confirmed
    sim = client.post(
        f"/api/bookings/{bid}/simulate-payment",
        json={"payment_type": "deposit_simulated"},
        headers=cust_headers,
    )
    assert sim.status_code == 200
    assert sim.json()["payment_simulation_status"] == "deposit_simulated"

    # Cancelling releases locked date so date is bookable again
    cancel = client.post(
        f"/api/bookings/{bid}/cancel",
        json={"reason": "Date moved to winter"},
        headers=cust_headers,
    )
    assert cancel.status_code == 200
    rebook = client.post(
        "/api/bookings",
        json={
            "vendor_id": vid,
            "event_type": "Mehndi",
            "event_date": target_date,
            "event_location": "Udaipur",
            "guest_count": 80,
            "budget": 80000,
        },
        headers=cust_headers,
    )
    assert rebook.status_code == 201
