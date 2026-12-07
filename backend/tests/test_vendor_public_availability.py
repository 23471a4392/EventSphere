"""Tests for GET /api/vendors/{vendor_id}/availability public availability endpoint."""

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


def test_public_vendor_availability_returns_blocked_range_and_404(client: TestClient):
    vendor_login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    )
    assert vendor_login.status_code == 200
    headers = {"Authorization": f"Bearer {vendor_login.json()['access_token']}"}

    profile = client.get("/api/vendors/me/profile", headers=headers).json()
    vid = profile["id"]

    block_res = client.post(
        "/api/vendors/me/availability/range",
        json={
            "start_date": "2099-09-10",
            "end_date": "2099-09-11",
            "status": "blocked",
            "note": "Private Gala Hold",
        },
        headers=headers,
    )
    assert block_res.status_code == 200

    res = client.get(f"/api/vendors/{vid}/availability?from_date=2099-09-01&to_date=2099-09-30")
    assert res.status_code == 200
    data = res.json()
    assert data["vendor_id"] == vid
    dates = {item["date"]: item for item in data["unavailable_dates"]}
    assert "2099-09-10" in dates
    assert "2099-09-11" in dates
    assert dates["2099-09-10"]["status"] == "blocked"

    assert client.get("/api/vendors/999999/availability").status_code == 404
