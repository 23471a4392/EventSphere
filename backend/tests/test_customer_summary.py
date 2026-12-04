"""Tests for Customer Celebration Spending Summary API."""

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


def test_customer_spending_summary_and_permissions(client: TestClient):
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    assert c_login.status_code == 200
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}

    res = client.get("/api/bookings/my/summary", headers=c_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_committed"] >= 0
    assert data["pending_value"] >= 0
    assert isinstance(data["spend_by_event_type"], list)
    assert len(data["spend_by_event_type"]) >= 1

    # Vendors cannot access customer summary endpoint
    v_login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    )
    v_headers = {"Authorization": f"Bearer {v_login.json()['access_token']}"}
    assert client.get("/api/bookings/my/summary", headers=v_headers).status_code == 403
