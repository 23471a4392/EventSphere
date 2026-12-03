# EventSphere

> **“Every Celebration Deserves Perfection.”**

EventSphere is a full-stack multi-vendor event booking and management marketplace connecting event hosts with curated photographers, decorators, caterers, venues, makeup artists, mehendi artists, DJs, florists, planners, live entertainment, invitation designers, and rental studios.

---

## Core Capabilities

- **15 Functional Service Categories**: Wedding Photography, Event Photography, Videography, Wedding Decorations, Birthday Decorations, Catering Services, Wedding Venues, Makeup Artists, Mehendi Artists, DJs and Music, Florists, Event Planners, Live Entertainment, Invitation Designers, and Rental Equipment.
- **Customer Portal**: Advanced multi-filter discovery (city, category, min/max budget, rating, availability date, experience, verified badge, sorting), side-by-side comparison (up to 4 vendors), multi-step booking wizard with calendar conflict prevention, custom quotation management (optional add-ons, discounts, taxes, expiry), favorites, verified reviews, real-time messaging, notifications, CSV export, and clearly labelled local demo payment simulation.
- **Vendor Studio Workspace**: KPI dashboard with Recharts revenue analytics, booking request acceptance/rejection/status progression, custom quotation builder, services & packages CRUD, validated portfolio image uploads, interactive monthly availability calendar + bulk date blocking, review replies, and studio settings.
- **Administrator Governance Panel**: Real-time database metrics, vendor approval/rejection/verification/featured management, customer suspension/reactivation, category CRUD, platform booking monitor, moderation & audit log, CSV exports, and persistent platform settings.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, React Router, Lucide Icons, Recharts, Vitest + React Testing Library
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2, Pydantic v2, PyJWT, bcrypt, Pillow, Pytest + HTTPX
- **Database**: Local SQLite (`backend/eventsphere.db`) with foreign keys enforced

---

## Quick Start (Windows)

### Option A: One-Click Launcher
Double-click `START_WEBSITE.bat` (or run it from Command Prompt / PowerShell). It checks Python & Node.js, creates `backend\.venv` if needed, initializes the SQLite database & seed data, launches FastAPI (`http://127.0.0.1:8000`) and Vite (`http://localhost:5173`), and opens the browser.

To stop both servers cleanly, run `STOP_WEBSITE.bat`.

### Option B: Manual Commands

#### 1. Backend Setup & Startup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### 2. Frontend Setup & Startup
```powershell
cd frontend
npm install
npm run dev -- --port 5173
```

#### 3. Database Initialization
The FastAPI `lifespan` handler automatically creates tables (`Base.metadata.create_all`) and seeds initial sample data idempotently if `users` is empty. To re-initialize from scratch:
```powershell
del backend\eventsphere.db
```
Then restart the backend server.

---

## Sample Account Credentials

All sample accounts and vendors are seeded locally for immediate testing (`is_sample_data = true` on sample showcase listings).

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Customer** | `customer@eventsphere.com` | `Customer@123` | Ananya Kapoor (has sample bookings, quotes, favorites, messages) |
| **Customer 2** | `arjun.mehta@eventsphere.com` | `Customer@123` | Arjun Mehta |
| **Vendor (Approved)** | `atelier.lumiere@eventsphere.com` | `Vendor@123` | Atelier Lumière Photography (Udaipur) |
| **Vendor (Approved)** | `maharani.decor@eventsphere.com` | `Vendor@123` | House of Maharani Decor (Jaipur) |
| **Vendor (Pending)** | `amber.atelier.pending@eventsphere.com` | `Vendor@123` | Pending admin approval demo |
| **Administrator** | `admin@eventsphere.com` | `Admin@123` | Arundhati Verma |

> The Login page (`/login`) also provides one-click **Quick Fill** buttons for Customer, Vendor, and Admin.

---

## Running Tests

### Backend (Pytest)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend (TypeScript Build + Vitest)
```powershell
cd frontend
npm run build
npm test
```

---

## Troubleshooting (Windows)

- **Port 8000 or 5173 already in use**: Run `STOP_WEBSITE.bat` or check `netstat -aon | findstr ":8000"`.
- **SQLite schema mismatch after model updates**: Delete `backend\eventsphere.db` and restart uvicorn to recreate the schema cleanly.
- **CORS errors in browser**: Ensure frontend is accessed via `http://localhost:5173` or `http://127.0.0.1:5173`, matching `CORS_ORIGINS` in `backend/.env`.
- **Image upload rejected**: Ensure uploaded files are valid `.jpg`, `.jpeg`, `.png`, or `.webp` images under 5 MB.

---

## Additional Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [TESTING_GUIDE.md](./TESTING_GUIDE.md)
- [DEVELOPMENT_TASKS.md](./DEVELOPMENT_TASKS.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)
- [CONTRIBUTOR_PROGRESS.md](./CONTRIBUTOR_PROGRESS.md)
