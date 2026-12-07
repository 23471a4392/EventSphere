"""Tests for GET /api/categories/{slug}/stats category benchmark endpoint."""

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


def test_get_category_stats_success_and_404(client: TestClient):
    cats_res = client.get("/api/categories")
    assert cats_res.status_code == 200
    first_slug = cats_res.json()[0]["slug"]

    stats_res = client.get(f"/api/categories/{first_slug}/stats")
    assert stats_res.status_code == 200
    data = stats_res.json()
    assert data["slug"] == first_slug
    assert data["approved_vendors"] >= 1
    assert data["verified_vendors"] >= 0
    assert data["min_starting_price"] <= data["avg_starting_price"] <= data["max_starting_price"]

    missing_res = client.get("/api/categories/does-not-exist-slug/stats")
    assert missing_res.status_code == 404
