"""Tests for admin governance, moderation, availability range blocking, upload security, and CSV exports."""

from datetime import date, timedelta
from io import BytesIO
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


def _login(client: TestClient, email: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_admin_categories_settings_and_moderation(client: TestClient):
    adm = _login(client, "admin@eventsphere.com", "Admin@123")
    cust = _login(client, "customer@eventsphere.com", "Customer@123")

    # Category CRUD
    c_create = client.post(
        "/api/admin/categories",
        headers=adm,
        json={"name": "Luxury Fireworks", "description": "Cold pyrotechnics", "display_order": 20},
    )
    assert c_create.status_code == 201
    cat_id = c_create.json()["id"]

    c_upd = client.put(
        f"/api/admin/categories/{cat_id}",
        headers=adm,
        json={"name": "Luxury Cold Fireworks", "is_active": False},
    )
    assert c_upd.status_code == 200
    assert c_upd.json()["name"] == "Luxury Cold Fireworks"
    assert client.delete(f"/api/admin/categories/{cat_id}", headers=adm).status_code == 200

    # Platform settings persistence
    s_upd = client.put(
        "/api/admin/settings",
        headers=adm,
        json={"settings": {"default_tax_rate": "12.0"}},
    )
    assert s_upd.status_code == 200
    settings_list = client.get("/api/admin/settings", headers=adm).json()
    assert any(s["key"] == "default_tax_rate" and s["value"] == "12.0" for s in settings_list)

    # Verify dashboard exposes commission simulation & booking status breakdown
    dash = client.get("/api/admin/dashboard", headers=adm)
    assert dash.status_code == 200
    d_json = dash.json()
    assert "simulated_commission_revenue" in d_json["stats"]
    assert len(d_json["booking_status_breakdown"]) >= 1

    # Report review & resolve hiding it
    vend = client.get("/api/vendors/1").json()
    assert len(vend["reviews"]) >= 1
    rev_id = vend["reviews"][0]["id"]

    rep = client.post(
        "/api/reports",
        headers=cust,
        json={"target_type": "review", "target_id": rev_id, "reason": "Spam check"},
    )
    assert rep.status_code == 201
    rep_id = rep.json()["id"]

    res_rep = client.patch(
        f"/api/admin/reports/{rep_id}",
        headers=adm,
        json={"status": "resolved", "admin_notes": "Hidden for audit", "hide_target_review": True},
    )
    assert res_rep.status_code == 200
    mod_data = client.get("/api/admin/reports", headers=adm).json()
    assert any(a["action"] == "resolve_resolved" for a in mod_data["audit_log"])


def test_availability_range_upload_validation_and_csv_exports(client: TestClient):
    vend = _login(client, "atelier.lumiere@eventsphere.com", "Vendor@123")
    cust = _login(client, "customer@eventsphere.com", "Customer@123")
    adm = _login(client, "admin@eventsphere.com", "Admin@123")

    start = date.today() + timedelta(days=90)
    end = start + timedelta(days=2)
    rng = client.post(
        "/api/vendors/me/availability/range",
        headers=vend,
        json={"start_date": start.isoformat(), "end_date": end.isoformat(), "status": "blocked", "note": "Studio holiday"},
    )
    assert rng.status_code == 200

    # Booking on blocked date must return 409
    bk = client.post(
        "/api/bookings",
        headers=cust,
        json={
            "vendor_id": 1,
            "event_type": "Wedding",
            "event_date": (start + timedelta(days=1)).isoformat(),
            "event_location": "Udaipur",
            "guest_count": 120,
            "budget": 90000,
        },
    )
    assert bk.status_code == 409

    # Booking exceeding studio max capacity must return 400
    cap_bk = client.post(
        "/api/bookings",
        headers=cust,
        json={
            "vendor_id": 1,
            "event_type": "Wedding",
            "event_date": (start + timedelta(days=15)).isoformat(),
            "event_location": "Udaipur",
            "guest_count": 5000,
            "budget": 90000,
        },
    )
    assert cap_bk.status_code == 400
    assert "maximum capacity" in cap_bk.json()["detail"].lower()

    # Reject non-image file upload
    bad_upload = client.post(
        "/api/vendors/me/portfolio",
        headers=vend,
        data={"title": "Invalid file"},
        files={"file": ("notes.txt", BytesIO(b"plain text"), "text/plain")},
    )
    assert bad_upload.status_code == 400

    # CSV exports return valid CSV headers
    bk_csv = client.get("/api/bookings/export/csv", headers=cust)
    assert bk_csv.status_code == 200
    assert "Booking Code,Customer,Vendor" in bk_csv.text

    v_csv = client.get("/api/admin/export/vendors-csv", headers=adm)
    assert v_csv.status_code == 200
    assert "Business Name,Owner,Email" in v_csv.text
