"""Tests for booking iCalendar (.ics) export and authorization."""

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


def test_booking_ics_calendar_export(client: TestClient):
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}

    other_login = client.post(
        "/api/auth/login",
        json={"email": "arjun.mehta@eventsphere.com", "password": "Customer@123"},
    )
    other_headers = {"Authorization": f"Bearer {other_login.json()['access_token']}"}

    bookings = client.get("/api/bookings/my", headers=c_headers).json()
    assert len(bookings) >= 1
    bid = bookings[0]["id"]
    bcode = bookings[0]["booking_code"]

    ics_res = client.get(f"/api/bookings/{bid}/ics", headers=c_headers)
    assert ics_res.status_code == 200
    assert "text/calendar" in ics_res.headers["content-type"]
    assert "BEGIN:VCALENDAR" in ics_res.text
    assert f"UID:{bcode}@eventsphere.com" in ics_res.text

    assert client.get(f"/api/bookings/{bid}/ics", headers=other_headers).status_code == 403
