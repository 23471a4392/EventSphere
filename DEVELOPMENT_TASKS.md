# EventSphere Development Tasks & Roadmap

This document tracks modular development tasks and their dependencies. Completed items reflect implemented and verified modules; future enhancements remain open for genuine contributor implementation.

## Phase 1–2: Foundation & Data Model
- [x] **T-01**: Project scaffolding (`backend/`, `frontend/`, `.env.example`, `.gitignore`) — *No dependencies*
- [x] **T-02**: SQLAlchemy 2.0 relational schema (20 tables with FKs, indexes, cascades) — *Depends on T-01*
- [x] **T-03**: Idempotent seed engine & local editorial SVG showcase assets for all 15 categories — *Depends on T-02*

## Phase 3: Authentication & Security
- [x] **T-04**: Bcrypt password hashing, PyJWT authentication, and role-based dependencies (`customer`, `vendor`, `admin`) — *Depends on T-02*
- [x] **T-05**: Customer & Vendor registration, login, profile updates, and password change endpoints — *Depends on T-04*

## Phase 4–6: Core Marketplace, Booking & Quotation Engines
- [x] **T-06**: Multi-filter Vendor Explore API (location, category, budget, rating, availability date, experience, verified, sorting, pagination) — *Depends on T-02*
- [x] **T-07**: Vendor Studio workspace APIs (packages CRUD, services CRUD, Pillow-validated image upload, calendar availability & range blocker) — *Depends on T-04*
- [x] **T-08**: Booking workflow & availability conflict guard (`Requested` → `Confirmed` → `Completed`, cancel rules, local demo payment simulation, CSV export) — *Depends on T-06, T-07*
- [x] **T-09**: Quotation engine (customer custom quote request, vendor itemized quote builder with optional add-ons/discount/tax/expiry, customer accept/decline) — *Depends on T-08*

## Phase 7–9: Interactions, Admin Panel & Luxury Frontend
- [x] **T-10**: Favorites, verified reviews + vendor replies, customer-vendor messaging, notifications, and content reports — *Depends on T-08*
- [x] **T-11**: Admin dashboard analytics, vendor approvals, customer suspension, category CRUD, moderation audit log, and persistent platform settings — *Depends on T-05, T-10*
- [x] **T-12**: Luxury Warm Ivory & Deep Burgundy UI across Landing, Explore, Categories, Vendor Detail, Compare, Customer/Vendor/Admin portals — *Depends on T-05..T-11*

## Phase 10–11: Real-Time, Exports, Optimization & Verification
- [x] **T-13**: End-to-end Pytest suite (all 16 workflows) and Vitest + TypeScript build verification — *Depends on T-12*
- [x] **T-14**: Real-time WebSocket push updates (`/api/ws`) for live notifications & instant messaging — *Depends on T-10*
- [x] **T-15**: Itemized quotation and booking summary PDF export (`ReportLab` + UI download buttons) — *Depends on T-08, T-09*
- [x] **T-16**: Route-level code splitting via `React.lazy` & `Suspense` — *Depends on T-12*
- [x] **T-17**: RFC 5545 iCalendar (`.ics`) export for customer & vendor bookings — *Depends on T-08*
- [x] **T-18**: Notification preference toggles, React `ErrorBoundary`, and luxury 404 `NotFoundPage` — *Depends on T-05, T-12*
- [x] **T-19**: Vendor Individual Services CRUD UI (`per_event`/`per_day`/`per_plate`/`per_hour`) & public service offerings display — *Depends on T-07, T-12*
- [x] **T-20**: Portfolio lightbox keyboard navigation (`Esc`, `←`, `→`) and gallery counter — *Depends on T-12*
- [x] **T-21**: Admin simulated commission analytics & booking pipeline status breakdown — *Depends on T-11*
- [x] **T-22**: Booking keyword search filters & vendor `max_capacity` guard on booking requests — *Depends on T-08*

## Future Open Tasks for Collaborative Development
- [ ] **T-23**: Dedicated E2E Playwright browser test suite across desktop, tablet, and mobile breakpoints
- [ ] **T-24**: Multi-day event package calendar splitting across non-consecutive dates
- [ ] **T-25**: Customer multi-vendor Event Budget & Checklist Planner workspace
- [ ] **T-26**: Vendor portfolio image metadata editing & drag-and-drop display order management
- [ ] **T-27**: GitHub Actions CI workflow (requires OAuth token with `workflow` scope)
