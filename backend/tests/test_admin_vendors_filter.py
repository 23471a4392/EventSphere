"""Tests for Admin Vendors status_counts summary and verified_only filtering."""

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


def test_admin_vendors_status_counts_and_verified_filter(client: TestClient):
    adm = client.post(
        "/api/auth/login",
        json={"email": "admin@eventsphere.com", "password": "Admin@123"},
    )
    assert adm.status_code == 200
    adm_headers = {"Authorization": f"Bearer {adm.json()['access_token']}"}

    res = client.get("/api/admin/vendors", headers=adm_headers)
    assert res.status_code == 200
    data = res.json()
    assert "status_counts" in data
    assert data["status_counts"]["all"] == data["total"]
    assert data["status_counts"]["pending"] >= 1

    verified_res = client.get("/api/admin/vendors?verified_only=true", headers=adm_headers)
    assert verified_res.status_code == 200
    assert all(v["is_verified"] is True for v in verified_res.json()["items"])
