# EventSphere Testing Guide

## 1. Automated Backend Integration Suite (Pytest)

Located across `backend/tests/` (18 test modules / test functions):
- `test_workflows.py`: End-to-end coverage of all 16 core marketplace workflows on an isolated in-memory SQLite database.
- `test_pdf_export.py`: Quotation & booking summary PDF generation and ownership access-control verification.
- `test_ics_export.py`: Booking iCalendar (`.ics`) generation and ownership access-control verification.
- `test_websocket.py`: JWT WebSocket rejection on invalid tokens and live `notification` + `chat_message` push delivery.
- `test_admin_and_availability.py`: Admin category CRUD, platform settings persistence, commission/status analytics, moderation audit log, availability date-range blocking, guest capacity guard, upload type validation, and CSV exports.
- `test_events_planner.py` & `test_event_guests.py`: Customer EventPlan, checklist budgets, EventGuest RSVP CRUD, and guest CSV roster export.
- `test_booking_reschedule.py` & `test_customer_summary.py`: Booking reschedule conflict/lock relocation checks and customer spending summary aggregations.
- `test_portfolio_manage.py` & `test_vendor_analytics.py`: Portfolio metadata editing, permissions, vendor package breakdown analytics, and CSV export.
- `test_audit_log_filter.py`, `test_admin_bookings_filter.py`, `test_admin_customers_csv.py`, `test_admin_vendors_filter.py`, & `test_notifications_manage.py`: Admin audit-log/booking/vendor filters, customer CSV export, notification type filters, and clear-read endpoint.

All 16 core workflows covered in `test_workflows.py`:
1. Customer registration & login
2. Vendor registration
3. Admin vendor approval
4. Vendor package creation & validated PNG portfolio upload
5. Vendor search, filtering, sorting, and side-by-side comparison
6. Favorites toggle & list
7. Booking creation + availability conflict prevention (`409 Conflict`)
8. Vendor booking approval & calendar lock
9. Itemized quotation creation with optional add-ons, discount, and tax
10. Customer quotation acceptance with optional item selection
11. Booking cancellation & date unlock
12. Review submission & vendor reply
13. Notifications read & read-all
14. Customer-vendor messaging
15. Admin statistics & account suspension/reactivation
16. Role-based access control (`403 Forbidden`)

Run:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

## 2. Automated Frontend Tests & Build (Vitest + TypeScript)

Located at `frontend/src/test/App.test.tsx`.

Run:
```powershell
cd frontend
npm run build
npm test
```

## 3. Manual End-to-End Verification Checklist
- Launch via `START_WEBSITE.bat` and verify `http://localhost:5173`.
- Verify responsive layouts across desktop, tablet, and mobile viewports.
- Confirm CSV downloads (`My Bookings`, `Vendor Bookings`, `Admin Vendors`) contain real rows.
- Verify clearly labelled local demo payment simulation on confirmed bookings.
