"""Tests for itemized quotation and booking PDF exports and access controls."""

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


def test_quotation_and_booking_pdf_exports(client: TestClient):
    c_login = client.post(
        "/api/auth/login",
        json={"email": "customer@eventsphere.com", "password": "Customer@123"},
    )
    assert c_login.status_code == 200
    c_headers = {"Authorization": f"Bearer {c_login.json()['access_token']}"}

    other_login = client.post(
        "/api/auth/login",
        json={"email": "arjun.mehta@eventsphere.com", "password": "Customer@123"},
    )
    other_headers = {"Authorization": f"Bearer {other_login.json()['access_token']}"}

    quotes = client.get("/api/quotations/my", headers=c_headers).json()
    assert len(quotes) >= 1
    qid = quotes[0]["id"]

    pdf_res = client.get(f"/api/quotations/{qid}/pdf", headers=c_headers)
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"
    assert pdf_res.content.startswith(b"%PDF-")

    # Another customer cannot download someone else's quotation PDF
    assert client.get(f"/api/quotations/{qid}/pdf", headers=other_headers).status_code == 403

    bookings = client.get("/api/bookings/my", headers=c_headers).json()
    assert len(bookings) >= 1
    bid = bookings[0]["id"]

    bk_pdf = client.get(f"/api/bookings/{bid}/pdf", headers=c_headers)
    assert bk_pdf.status_code == 200
    assert bk_pdf.headers["content-type"] == "application/pdf"
    assert bk_pdf.content.startswith(b"%PDF-")
    assert client.get(f"/api/bookings/{bid}/pdf", headers=other_headers).status_code == 403
