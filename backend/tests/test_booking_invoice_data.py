"""Tests for GET /api/bookings/{booking_id}/invoice-data structured breakdown."""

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


def test_booking_invoice_data_breakdown_and_access(client: TestClient):
    cust_headers = _login(client, "customer@eventsphere.com", "Customer@123")
    vendor_headers = _login(client, "atelier.lumiere@eventsphere.com", "Vendor@123")

    cust_bookings = client.get("/api/bookings/my", headers=cust_headers).json()
    assert len(cust_bookings) >= 1
    booking = cust_bookings[0]

    res = client.get(f"/api/bookings/{booking['id']}/invoice-data", headers=cust_headers)
    assert res.status_code == 200
    inv = res.json()
    assert inv["invoice_number"] == f"INV-{booking['booking_code']}"
    assert inv["total_amount"] == round(float(booking["total_amount"]), 2)
    assert len(inv["line_items"]) >= 1
    assert inv["recommended_deposit_30_pct"] == round(inv["total_amount"] * 0.30, 2)

    # Non-owning vendor should receive 403 or owning vendor 200
    other_vendor = client.post(
        "/api/auth/register/vendor",
        json={
            "full_name": "Other Studio",
            "email": "other.invoice@eventsphere.com",
            "password": "Password@123",
            "business_name": "Other Studio",
            "city": "Pune",
            "starting_price": 50000,
            "category_ids": [1],
        },
    )
    assert other_vendor.status_code == 201
    other_headers = {"Authorization": f"Bearer {other_vendor.json()['access_token']}"}
    assert client.get(f"/api/bookings/{booking['id']}/invoice-data", headers=other_headers).status_code == 403
    assert client.get("/api/bookings/999999/invoice-data", headers=vendor_headers).status_code == 404
