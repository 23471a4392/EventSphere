"""Tests for searchable, paginated Admin Action Audit Log API."""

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


def test_admin_audit_log_search_filter_and_pagination(client: TestClient):
    adm_login = client.post(
        "/api/auth/login",
        json={"email": "admin@eventsphere.com", "password": "Admin@123"},
    )
    assert adm_login.status_code == 200
    adm_headers = {"Authorization": f"Bearer {adm_login.json()['access_token']}"}

    # Generate distinct audit actions
    assert (
        client.post(
            "/api/admin/categories",
            headers=adm_headers,
            json={"name": "Royal Elephants", "description": "Processions", "display_order": 30},
        ).status_code
        == 201
    )
    assert (
        client.put(
            "/api/admin/settings",
            headers=adm_headers,
            json={"settings": {"platform_commission_rate": "14"}},
        ).status_code
        == 200
    )

    all_res = client.get("/api/admin/audit-log", headers=adm_headers)
    assert all_res.status_code == 200
    assert all_res.json()["total"] >= 2

    cat_filtered = client.get(
        "/api/admin/audit-log?target_type=category&q=Elephants",
        headers=adm_headers,
    )
    assert cat_filtered.status_code == 200
    items = cat_filtered.json()["items"]
    assert len(items) == 1
    assert items[0]["target_type"] == "category"
    assert "Elephants" in items[0]["details"]

    # Customer cannot view audit log
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}
    assert client.get("/api/admin/audit-log", headers=c_headers).status_code == 403
