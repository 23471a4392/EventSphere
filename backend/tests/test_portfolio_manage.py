"""Tests for vendor portfolio image metadata editing and display ordering."""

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


def test_vendor_portfolio_metadata_update_and_permissions(client: TestClient):
    v_login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    )
    assert v_login.status_code == 200
    v_headers = {"Authorization": f"Bearer {v_login.json()['access_token']}"}

    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}

    prof = client.get("/api/vendors/me/profile", headers=v_headers).json()
    imgs = prof["portfolio_images"]
    assert len(imgs) >= 1
    first = imgs[0]

    # Customers cannot edit portfolio metadata
    assert (
        client.patch(
            f"/api/vendors/me/portfolio/{first['id']}",
            headers=c_headers,
            json={"title": "Unauthorized"},
        ).status_code
        == 403
    )

    upd = client.patch(
        f"/api/vendors/me/portfolio/{first['id']}",
        headers=v_headers,
        json={
            "title": "Royal Udaipur Mandap Dusk",
            "caption": "Shot on 50mm f/1.2",
            "event_type": "Luxury Wedding",
            "display_order": 5,
        },
    )
    assert upd.status_code == 200
    body = upd.json()
    assert body["title"] == "Royal Udaipur Mandap Dusk"
    assert body["caption"] == "Shot on 50mm f/1.2"
    assert body["event_type"] == "Luxury Wedding"
    assert body["display_order"] == 5

    # Missing ID returns 404
    assert (
        client.patch(
            "/api/vendors/me/portfolio/999999",
            headers=v_headers,
            json={"title": "Missing"},
        ).status_code
        == 404
    )
