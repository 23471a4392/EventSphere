"""End-to-end integration test suite covering all 16 EventSphere workflows."""

from datetime import date, timedelta
from io import BytesIO
from PIL import Image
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


def _auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_complete_eventsphere_workflows(client: TestClient):
    # 1. Customer registration and login
    reg_c = client.post(
        "/api/auth/register/customer",
        json={
            "email": "new.client@example.com",
            "password": "Password123!",
            "full_name": "Kavya Nair",
            "phone": "+91 98100 00010",
            "city": "Mumbai",
        },
    )
    assert reg_c.status_code == 201, reg_c.text
    customer_token = reg_c.json()["access_token"]
    customer_id = reg_c.json()["user"]["id"]

    login_c = client.post(
        "/api/auth/login",
        json={"email": "new.client@example.com", "password": "Password123!"},
    )
    assert login_c.status_code == 200

    # 2. Vendor registration (pending approval)
    cats = client.get("/api/categories").json()
    assert len(cats) == 15

    reg_v = client.post(
        "/api/auth/register/vendor",
        json={
            "email": "new.studio@example.com",
            "password": "VendorPass123!",
            "full_name": "Devansh Sethi",
            "business_name": "Sethi Royal Florals",
            "city": "Jaipur",
            "years_experience": 6,
            "starting_price": 45000,
            "category_ids": [cats[0]["id"], cats[10]["id"]],
        },
    )
    assert reg_v.status_code == 201, reg_v.text
    vendor_token = reg_v.json()["access_token"]

    # Role-based restriction: customer cannot access admin dashboard
    assert client.get("/api/admin/dashboard", headers=_auth_headers(customer_token)).status_code == 403
    assert client.get("/api/vendors/me/dashboard", headers=_auth_headers(customer_token)).status_code == 403

    # 3. Admin login & vendor approval
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@eventsphere.com", "password": "Admin@123"},
    )
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]

    pending_res = client.get("/api/admin/vendors?status=pending", headers=_auth_headers(admin_token)).json()
    new_vendor = next(v for v in pending_res["items"] if v["business_name"] == "Sethi Royal Florals")
    vendor_id = new_vendor["id"]

    approve_res = client.patch(
        f"/api/admin/vendors/{vendor_id}/approval",
        headers=_auth_headers(admin_token),
        json={"approval_status": "approved", "is_verified": True},
    )
    assert approve_res.status_code == 200

    # 4. Vendor service & package creation + portfolio upload
    pkg_res = client.post(
        "/api/vendors/me/packages",
        headers=_auth_headers(vendor_token),
        json={
            "name": "Jaipur Courtyard Florals",
            "description": "Exotic blooms and mandap floral styling",
            "price": 72000,
            "duration_hours": 10,
            "deliverables": ["Floral Mandap", "20 Table Centerpieces"],
            "max_guests": 300,
            "is_popular": True,
        },
    )
    assert pkg_res.status_code == 201, pkg_res.text
    pkg_id = pkg_res.json()["id"]

    # Upload real generated PNG to portfolio
    buf = BytesIO()
    Image.new("RGB", (64, 64), color=(100, 30, 53)).save(buf, format="PNG")
    buf.seek(0)
    up_res = client.post(
        "/api/vendors/me/portfolio",
        headers=_auth_headers(vendor_token),
        data={"title": "Rose Arch", "event_type": "Wedding", "is_cover": "true"},
        files={"file": ("arch.png", buf, "image/png")},
    )
    assert up_res.status_code == 201, up_res.text

    # 5. Vendor search, filters, sorting, and comparison
    search_res = client.get("/api/vendors?location=Jaipur&verified_only=true&sort=lowest_price")
    assert search_res.status_code == 200
    assert any(v["id"] == vendor_id for v in search_res.json()["items"])

    comp_res = client.get(f"/api/vendors/compare?ids=1,{vendor_id}")
    assert comp_res.status_code == 200
    assert len(comp_res.json()) == 2

    # 6. Favorites toggle
    fav_on = client.post(f"/api/favorites/{vendor_id}/toggle", headers=_auth_headers(customer_token))
    assert fav_on.json()["favorited"] is True
    assert any(v["id"] == vendor_id for v in client.get("/api/favorites", headers=_auth_headers(customer_token)).json())

    # 7. Booking creation + availability conflict guard
    event_day = (date.today() + timedelta(days=45)).isoformat()
    bk_res = client.post(
        "/api/bookings",
        headers=_auth_headers(customer_token),
        json={
            "vendor_id": vendor_id,
            "package_id": pkg_id,
            "event_type": "Wedding",
            "event_date": event_day,
            "event_location": "Rambagh Palace, Jaipur",
            "guest_count": 250,
            "required_services": ["Floral Mandap"],
            "additional_requirements": "Burgundy and ivory roses",
            "budget": 75000,
        },
    )
    assert bk_res.status_code == 201, bk_res.text
    booking_id = bk_res.json()["id"]

    # 8. Vendor booking approval -> locks calendar date
    acc_res = client.patch(
        f"/api/bookings/{booking_id}/status",
        headers=_auth_headers(vendor_token),
        json={"status": "Confirmed", "note": "Date confirmed"},
    )
    assert acc_res.status_code == 200
    assert acc_res.json()["status"] == "Confirmed"

    # Conflicting booking on same date must fail with 409
    conflict_res = client.post(
        "/api/bookings",
        headers=_auth_headers(customer_token),
        json={
            "vendor_id": vendor_id,
            "event_type": "Reception",
            "event_date": event_day,
            "event_location": "Jaipur",
            "guest_count": 100,
            "budget": 50000,
        },
    )
    assert conflict_res.status_code == 409

    # 9. Quotation creation & 10. Customer quotation acceptance
    quote_day = (date.today() + timedelta(days=60)).isoformat()
    q_res = client.post(
        "/api/quotations",
        headers=_auth_headers(vendor_token),
        json={
            "customer_id": customer_id,
            "title": "Sangeet Floral Canopy Proposal",
            "event_type": "Sangeet",
            "event_date": quote_day,
            "event_location": "Jaipur",
            "guest_count": 180,
            "discount_amount": 5000,
            "tax_rate": 18.0,
            "status": "Sent",
            "items": [
                {"item_name": "Canopy Installation", "item_type": "service", "quantity": 1, "unit_price": 55000},
                {"item_name": "Extra Table Garlands", "item_type": "optional", "quantity": 1, "unit_price": 10000},
            ],
        },
    )
    assert q_res.status_code == 201, q_res.text
    q_data = q_res.json()
    optional_item_id = next(i["id"] for i in q_data["items"] if i["item_type"] == "optional")

    acc_q = client.post(
        f"/api/quotations/{q_data['id']}/respond",
        headers=_auth_headers(customer_token),
        json={"action": "accept", "selected_optional_item_ids": [optional_item_id]},
    )
    assert acc_q.status_code == 200, acc_q.text
    assert acc_q.json()["status"] == "Accepted"
    assert acc_q.json()["booking_id"] is not None
    # (55000 + 10000 - 5000) * 1.18 = 70800
    assert acc_q.json()["total_amount"] == 70800.0

    # 11. Booking cancellation (cancel the newly created booking from quote)
    cancel_res = client.post(
        f"/api/bookings/{acc_q.json()['booking_id']}/cancel",
        headers=_auth_headers(customer_token),
        json={"reason": "Date shifted by family"},
    )
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "Cancelled"

    # 12. Complete original booking & submit Review + Vendor Reply
    comp_bk = client.patch(
        f"/api/bookings/{booking_id}/status",
        headers=_auth_headers(vendor_token),
        json={"status": "Completed", "note": "Completed event"},
    )
    assert comp_bk.status_code == 200

    rev_res = client.post(
        "/api/reviews",
        headers=_auth_headers(customer_token),
        json={
            "booking_id": booking_id,
            "rating": 5,
            "title": "Stunning florals",
            "comment": "Every flower installation looked extraordinary.",
        },
    )
    assert rev_res.status_code == 201
    rev_id = rev_res.json()["id"]

    reply_res = client.post(
        f"/api/reviews/{rev_id}/reply",
        headers=_auth_headers(vendor_token),
        json={"reply": "Thank you Kavya!"},
    )
    assert reply_res.status_code == 200
    assert reply_res.json()["vendor_reply"] == "Thank you Kavya!"

    # 13. Notifications & 14. Messaging
    conv_res = client.post(
        "/api/conversations",
        headers=_auth_headers(customer_token),
        json={
            "vendor_id": vendor_id,
            "subject": "Album & Floral Care",
            "initial_message": "Thank you for the wonderful setup!",
        },
    )
    assert conv_res.status_code == 201
    conv_id = conv_res.json()["id"]

    reply_msg = client.post(
        f"/api/conversations/{conv_id}/messages",
        headers=_auth_headers(vendor_token),
        json={"content": "Our pleasure working with you!"},
    )
    assert reply_msg.status_code == 201

    notifs = client.get("/api/notifications", headers=_auth_headers(customer_token)).json()
    assert len(notifs) > 0
    assert client.post("/api/notifications/read-all", headers=_auth_headers(customer_token)).status_code == 200

    # 15. Admin management: dashboard stats, categories, settings, suspend/reactivate
    adm_dash = client.get("/api/admin/dashboard", headers=_auth_headers(admin_token))
    assert adm_dash.status_code == 200
    assert adm_dash.json()["stats"]["active_vendors"] >= 16

    susp = client.patch(
        f"/api/admin/users/{customer_id}/suspend",
        headers=_auth_headers(admin_token),
        json={"is_suspended": True, "reason": "Policy test"},
    )
    assert susp.status_code == 200
    # 16. Role/suspension enforcement
    assert client.get("/api/bookings/my", headers=_auth_headers(customer_token)).status_code == 403

    reactivate = client.patch(
        f"/api/admin/users/{customer_id}/suspend",
        headers=_auth_headers(admin_token),
        json={"is_suspended": False},
    )
    assert reactivate.status_code == 200
    assert client.get("/api/bookings/my", headers=_auth_headers(customer_token)).status_code == 200
