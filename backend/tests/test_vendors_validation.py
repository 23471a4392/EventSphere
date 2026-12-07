"""Boundary and filter validation tests for vendor discovery, compare, and availability."""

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


def test_vendor_explore_sorting_budget_filter_and_compare_limits(client: TestClient):
    low_sort = client.get("/api/vendors?sort=lowest_price&limit=10").json()
    prices = [v["starting_price"] for v in low_sort["items"]]
    assert prices == sorted(prices)

    verified = client.get("/api/vendors?verified_only=true&limit=10").json()
    assert all(v["is_verified"] for v in verified["items"])

    # Invalid compare ID format returns 400
    assert client.get("/api/vendors/compare?ids=1,notanumber").status_code == 400

    # Passing > 4 IDs truncates cleanly to at most 4 returned studios
    ids = [str(v["id"]) for v in low_sort["items"][:6]]
    if len(ids) >= 5:
        cmp_res = client.get(f"/api/vendors/compare?ids={','.join(ids)}")
        assert cmp_res.status_code == 200
        assert len(cmp_res.json()) <= 4

    assert client.get("/api/vendors/unknown-studio-slug-999").status_code == 404


def test_vendor_availability_range_boundary_rejections(client: TestClient):
    login = client.post(
        "/api/auth/login",
        json={"email": "atelier.lumiere@eventsphere.com", "password": "Vendor@123"},
    )
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    # Inverted dates rejected with 400
    inverted = client.post(
        "/api/vendors/me/availability/range",
        json={"start_date": "2099-08-20", "end_date": "2099-08-15", "status": "blocked"},
        headers=headers,
    )
    assert inverted.status_code == 400

    # Range > 60 days rejected with 400
    too_long = client.post(
        "/api/vendors/me/availability/range",
        json={"start_date": "2099-01-01", "end_date": "2099-04-01", "status": "blocked"},
        headers=headers,
    )
    assert too_long.status_code == 400
