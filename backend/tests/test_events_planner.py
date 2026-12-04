"""Tests for Customer Event Budget & Checklist Planner CRUD and authorization."""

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


def test_event_planner_crud_and_checklist(client: TestClient):
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}

    v_login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    )
    v_headers = {"Authorization": f"Bearer {v_login.json()['access_token']}"}

    # Vendors cannot access customer event planner
    assert client.get("/api/events", headers=v_headers).status_code == 403

    # Seeded sample plan exists
    plans = client.get("/api/events", headers=c_headers).json()
    assert len(plans) >= 1

    # Create new event plan
    created = client.post(
        "/api/events",
        headers=c_headers,
        json={
            "title": "Summer Engagement Brunch",
            "event_type": "Engagement",
            "city": "Mumbai",
            "guest_count": 80,
            "total_budget": 300000,
        },
    )
    assert created.status_code == 201
    eid = created.json()["id"]

    # Add checklist item and check allocated_total
    item = client.post(
        f"/api/events/{eid}/checklist",
        headers=c_headers,
        json={"title": "Confirm Florist", "category_label": "Florists", "allocated_budget": 65000},
    )
    assert item.status_code == 201
    item_id = item.json()["id"]

    toggled = client.patch(f"/api/events/{eid}/checklist/{item_id}/toggle", headers=c_headers)
    assert toggled.status_code == 200
    assert toggled.json()["is_completed"] is True

    updated_plans = client.get("/api/events", headers=c_headers).json()
    target = next(p for p in updated_plans if p["id"] == eid)
    assert target["allocated_total"] == 65000.0

    assert client.delete(f"/api/events/{eid}/checklist/{item_id}", headers=c_headers).status_code == 200
    assert client.delete(f"/api/events/{eid}", headers=c_headers).status_code == 200
