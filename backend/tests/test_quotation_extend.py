"""Tests for PATCH /api/quotations/{quotation_id}/extend endpoint."""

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


def test_extend_quotation_expiry_and_validations(client: TestClient):
    vendor_headers = _login(client, "atelier.lumiere@eventsphere.com", "Vendor@123")
    cust_headers = _login(client, "customer@eventsphere.com", "Customer@123")

    me_cust = client.get("/api/auth/me", headers=cust_headers).json()
    cust_id = me_cust["user"]["id"]

    # Create quotation initially expiring yesterday (auto-marks Expired on creation/read)
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    create_res = client.post(
        "/api/quotations",
        json={
            "customer_id": cust_id,
            "title": "Pre-Wedding Film Quote",
            "event_type": "Pre-Wedding",
            "expiry_date": yesterday,
            "status": "Sent",
            "discount_amount": 0,
            "tax_rate": 18,
            "items": [
                {"item_name": "2-Day Crew", "quantity": 1, "unit_price": 75000, "item_type": "service", "is_selected": True}
            ],
        },
        headers=vendor_headers,
    )
    assert create_res.status_code == 201
    qid = create_res.json()["id"]

    # Past extension rejected
    past_res = client.patch(
        f"/api/quotations/{qid}/extend",
        json={"new_expiry_date": yesterday},
        headers=vendor_headers,
    )
    assert past_res.status_code == 400

    # Customer cannot call extend
    assert (
        client.patch(
            f"/api/quotations/{qid}/extend",
            json={"new_expiry_date": (date.today() + timedelta(days=14)).isoformat()},
            headers=cust_headers,
        ).status_code
        == 403
    )

    # Valid future extension restores Sent status and notifies customer
    new_exp = (date.today() + timedelta(days=14)).isoformat()
    ok_res = client.patch(
        f"/api/quotations/{qid}/extend",
        json={"new_expiry_date": new_exp, "note": "Held dates for 2 more weeks"},
        headers=vendor_headers,
    )
    assert ok_res.status_code == 200
    body = ok_res.json()
    assert body["expiry_date"] == new_exp
    assert body["status"] == "Sent"
    assert "Held dates for 2 more weeks" in (body["notes"] or "")
