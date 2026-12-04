# Contributor Progress Log

> Record only genuine, verified contributions and test outcomes here. Do not add fabricated commits, contributors, or unverified test claims.

| Task ID | Area | Status | Notes |
| --- | --- | --- | --- |
| T-01 – T-13 | Core EventSphere Full-Stack Platform | Implemented | Built locally with FastAPI, SQLite, React, TypeScript, Tailwind CSS, Pytest, and Vitest (PRs #1–#10). |
| T-14 | WebSocket Live Messaging & Notifications | Implemented | Added `ConnectionManager`, `/api/ws` JWT auth, and live React Context updates (PR #12). |
| T-15 | PDF Invoice / Quotation Export | Implemented | Added `ReportLab` PDF generators and `/api/quotations/{id}/pdf`, `/api/bookings/{id}/pdf` (PR #11). |
| T-16 | Lazy Route Code-Splitting | Implemented | Split customer/vendor/admin routes with `React.lazy` & `Suspense` (PR #15). |
| T-17 | Booking iCalendar (`.ics`) Export | Implemented | Added RFC 5545 `.ics` export endpoint & UI download buttons (PR #16). |
| T-18 | Notification Preferences, ErrorBoundary & 404 | Implemented | Added interactive notification toggles, `ErrorBoundary`, and `NotFoundPage` (PR #17). |
| T-19 | Vendor Individual Services UI | Implemented | Added Individual Services CRUD tab and `VendorDetailPage` display (PR #18). |
| T-20 | Portfolio Lightbox Keyboard Nav | Implemented | Added `Esc`/`←`/`→` navigation and Prev/Next gallery controls (PR #19). |
| T-21 | Admin Commission & Pipeline Breakdown | Implemented | Added simulated commission revenue and status pipeline breakdown (PR #20). |
| T-22 | Booking Search & Capacity Validation | Implemented | Added booking search inputs and `max_capacity` guard (PR #21). |
| T-23 – T-27 | Playwright E2E, Event Planner, CI Workflow | Open | Available for contributor pickup. |
