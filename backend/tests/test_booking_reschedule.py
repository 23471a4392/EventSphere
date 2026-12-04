from datetime import date, timedelta


def _login(client, email: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_reschedule_confirmed_booking_moves_date_and_prevents_conflicts(client):
    cust_headers = _login(client, "ananya.kapoor@eventsphere.com", "Customer123!")
    vendor_headers = _login(client, "aarav.sharma@eventsphere.com", "Vendor123!")

    bookings_res = client.get("/api/bookings/my", headers=cust_headers)
    assert bookings_res.status_code == 200
    bookings = bookings_res.json()
    active = next(b for b in bookings if b["status"] in ("Requested", "Confirmed", "Quotation Sent"))

    future_d1 = (date.today() + timedelta(days=95)).isoformat()
    res = client.patch(
        f"/api/bookings/{active['id']}/reschedule",
        json={"new_event_date": future_d1, "reason": "Venue shift to Saturday evening"},
        headers=cust_headers,
    )
    assert res.status_code == 200
    updated = res.json()
    assert updated["event_date"] == future_d1
    assert any("Rescheduled" in h["note"] for h in updated["status_history"])

    # Past date should be rejected
    past_d = (date.today() - timedelta(days=3)).isoformat()
    bad_past = client.patch(
        f"/api/bookings/{active['id']}/reschedule",
        json={"new_event_date": past_d},
        headers=cust_headers,
    )
    assert bad_past.status_code == 400

    # Same date should be rejected
    bad_same = client.patch(
        f"/api/bookings/{active['id']}/reschedule",
        json={"new_event_date": future_d1},
        headers=cust_headers,
    )
    assert bad_same.status_code == 400

    # Blocked vendor date should conflict (409)
    blocked_day = (date.today() + timedelta(days=110)).isoformat()
    block_res = client.post(
        "/api/vendors/me/availability",
        json={"blocked_date": blocked_day, "status": "unavailable", "note": "Private event"},
        headers=vendor_headers,
    )
    assert block_res.status_code in (200, 201)

    if active["vendor_id"] == block_res.json()["vendor_id"]:
        conflict = client.patch(
            f"/api/bookings/{active['id']}/reschedule",
            json={"new_event_date": blocked_day},
            headers=cust_headers,
        )
        assert conflict.status_code in (400, 409)
