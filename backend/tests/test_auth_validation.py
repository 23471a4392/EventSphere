"""Boundary and negative validation tests for authentication endpoints."""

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


def test_duplicate_email_wrong_password_and_change_password_validation(client: TestClient):
    # Duplicate case-insensitive customer registration returns 400
    dup = client.post(
        "/api/auth/register/customer",
        json={"full_name": "Dup User", "email": "CUSTOMER@EVENTSPHERE.COM", "password": "Password@123"},
    )
    assert dup.status_code == 400

    # Unauthenticated /me returns 401
    assert client.get("/api/auth/me").status_code == 401

    # Invalid password login returns 401
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401

    # Valid customer login + password change boundary checks
    login_res = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    assert login_res.status_code == 200
    headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

    wrong_cur = client.post(
        "/api/auth/change-password",
        json={"current_password": "NotCurrent123", "new_password": "NewPassword@123"},
        headers=headers,
    )
    assert wrong_cur.status_code == 400

    same_pwd = client.post(
        "/api/auth/change-password",
        json={"current_password": "Customer@123", "new_password": "Customer@123"},
        headers=headers,
    )
    assert same_pwd.status_code == 400

    ok_change = client.post(
        "/api/auth/change-password",
        json={"current_password": "Customer@123", "new_password": "NewCustomer@456"},
        headers=headers,
    )
    assert ok_change.status_code == 200

    # New password works for subsequent login
    re_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "NewCustomer@456"},
    )
    assert re_login.status_code == 200


def test_vendor_blocked_from_customer_profile_update(client: TestClient):
    vendor_login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    )
    headers = {"Authorization": f"Bearer {vendor_login.json()['access_token']}"}
    res = client.put("/api/auth/me/customer-profile", json={"city": "Mumbai"}, headers=headers)
    assert res.status_code == 403
