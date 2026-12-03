# EventSphere Testing Guide

## 1. Automated Backend Integration Suite (Pytest)

Located at `backend/tests/test_workflows.py`. Uses an isolated in-memory SQLite database with seeded data and tests all 16 core workflows end-to-end:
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
