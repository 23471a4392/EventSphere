"""Tests for notification category filtering and clearing read alerts."""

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


def test_notifications_filter_by_type_and_clear_read(client: TestClient):
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    assert c_login.status_code == 200
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}

    all_notifs = client.get("/api/notifications", headers=c_headers).json()
    assert len(all_notifs) >= 2

    quote_notifs = client.get("/api/notifications?notif_type=quotation", headers=c_headers).json()
    assert len(quote_notifs) >= 1
    assert all(n["type"] == "quotation" for n in quote_notifs)

    first_id = all_notifs[0]["id"]
    assert client.patch(f"/api/notifications/{first_id}/read", headers=c_headers).status_code == 200

    cleared = client.delete("/api/notifications/clear-read", headers=c_headers)
    assert cleared.status_code == 200
    assert cleared.json()["deleted"] >= 1
