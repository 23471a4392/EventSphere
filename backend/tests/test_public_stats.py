"""Tests for GET /api/public/stats city and category distribution endpoint."""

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


def test_public_stats_returns_sorted_cities_and_top_categories(client: TestClient):
    res = client.get("/api/public/stats")
    assert res.status_code == 200
    body = res.json()
    assert "cities" in body and len(body["cities"]) >= 1
    assert "top_categories" in body and len(body["top_categories"]) >= 1

    first_city = body["cities"][0]
    assert "city" in first_city
    assert first_city["vendor_count"] >= 1
    assert first_city["avg_starting_price"] >= 0

    counts = [c["vendor_count"] for c in body["cities"]]
    assert counts == sorted(counts, reverse=True)
