"""Tests for Admin Customers CSV export endpoint."""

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


def test_admin_export_customers_csv_and_authorization(client: TestClient):
    adm = client.post(
        "/api/auth/login",
        json={"email": "admin@eventsphere.com", "password": "Admin@123"},
    )
    assert adm.status_code == 200
    adm_headers = {"Authorization": f"Bearer {adm.json()['access_token']}"}

    csv_res = client.get("/api/admin/customers/export/csv", headers=adm_headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert "User ID,Full Name,Email" in csv_res.text
    assert "customer@eventsphere.com" in csv_res.text

    # Customer role rejected
    cust = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    cust_headers = {"Authorization": f"Bearer {cust.json()['access_token']}"}
    assert client.get("/api/admin/customers/export/csv", headers=cust_headers).status_code == 403
