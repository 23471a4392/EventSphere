"""Tests for admin booking status counts and event-date range filtering."""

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


def test_admin_bookings_status_counts_and_date_filter(client: TestClient):
    adm = client.post(
        "/api/auth/login",
        json={"email": "admin@eventsphere.com", "password": "Admin@123"},
    )
    assert adm.status_code == 200
    adm_headers = {"Authorization": f"Bearer {adm.json()['access_token']}"}

    res = client.get("/api/admin/bookings", headers=adm_headers)
    assert res.status_code == 200
    body = res.json()
    assert "status_counts" in body
    assert body["status_counts"]["All"] == body["total"]

    far_future = (date.today() + timedelta(days=3650)).isoformat()
    empty_res = client.get(f"/api/admin/bookings?date_from={far_future}", headers=adm_headers)
    assert empty_res.status_code == 200
    assert empty_res.json()["total"] == 0
