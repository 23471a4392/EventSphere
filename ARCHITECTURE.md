# EventSphere Architecture

## High-Level Topology

```
┌─────────────────────────────────────────┐
│     React 18 + Vite + TypeScript        │
│  Tailwind Luxury Design System (5173)   │
│  AuthContext · MarketplaceContext       │
└───────────────────┬─────────────────────┘
                    │ REST JSON + JWT Bearer + Multipart
                    ▼
┌─────────────────────────────────────────┐
│       FastAPI REST API (8000)           │
│  auth · categories · vendors · bookings │
│  quotations · interactions · admin      │
└───────────────────┬─────────────────────┘
                    │ SQLAlchemy 2 ORM
                    ▼
┌─────────────────────────────────────────┐
│   SQLite (eventsphere.db) + /uploads    │
│   20 Relational Tables (FK Enforced)    │
└─────────────────────────────────────────┘
```

## Backend Layering (`backend/app/`)
- `core/config.py`: Pydantic-settings configuration (`DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, `UPLOAD_DIR`).
- `core/database.py`: SQLAlchemy engine with `PRAGMA foreign_keys=ON` for SQLite.
- `core/security.py`: `bcrypt` password hashing, `PyJWT` token generation/validation, `get_current_user`, `require_role(...)`.
- `models/models.py`: All 20 relational ORM models with indexes, unique constraints, check constraints, and cascades.
- `schemas/schemas.py`: Pydantic v2 input validation and output serialization.
- `routers/`: Modular endpoint groups (`auth`, `categories`, `vendors`, `bookings`, `quotations`, `interactions`, `admin`).
- `services/`: `seed.py` (idempotent initialization), `sample_assets.py` (local SVG showcase generator), `notifications.py`.

## Frontend Layering (`frontend/src/`)
- `api/client.ts`: Centralized fetch wrapper with JWT injection, normalized error handling, CSV blob downloader, and asset URL resolution.
- `context/AuthContext.tsx`: Persistent session token, user role metadata, customer/vendor profile bootstrap.
- `context/MarketplaceContext.tsx`: Comparison tray (`localStorage` + up to 4 studios), wishlist toggle sync, unread notification badge, toast queue.
- `components/`: Reusable `Layout`, `VendorCard`, `StatusBadge`, `EmptyState`, `ConfirmModal`, `ProtectedRoute`.
- `pages/`: Role-separated Customer, Vendor (`pages/vendor/`), and Admin (`pages/admin/`) views.

## Booking & Quotation State Machines
- **Booking Statuses**: `Requested` → `Under Review` → `Quotation Sent` → `Confirmed` → `In Progress` → `Completed` (plus `Cancelled` / `Rejected`).
- **Availability Guard**: Confirming a booking or accepting a quotation validates that the vendor has no `blocked` or `booked` entry on `event_date` and locks the date in `availability`. Cancelling releases the lock.
- **Security**: Passwords are salted & hashed via `bcrypt`; uploads verify file extension (`.jpg/.jpeg/.png/.webp`), 5 MB size cap, and Pillow image integrity; every protected endpoint verifies user ownership or role.
