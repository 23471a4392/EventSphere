"""Tests for vendor dashboard package breakdown and monthly analytics CSV export."""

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


def test_vendor_package_breakdown_and_analytics_csv_export(client: TestClient):
    v_login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    )
    assert v_login.status_code == 200
    v_headers = {"Authorization": f"Bearer {v_login.json()['access_token']}"}

    dash = client.get("/api/vendors/me/dashboard", headers=v_headers)
    assert dash.status_code == 200
    payload = dash.json()
    assert "package_breakdown" in payload
    assert isinstance(payload["package_breakdown"], list)
    assert len(payload["package_breakdown"]) >= 1

    csv_res = client.get("/api/vendors/me/analytics/export", headers=v_headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "Month,Confirmed/Completed Bookings,Revenue (INR)" in csv_res.text

    # Customer cannot export vendor analytics
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}
    assert client.get("/api/vendors/me/analytics/export", headers=c_headers).status_code == 403
