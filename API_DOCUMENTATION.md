# EventSphere REST API Documentation

Base URL (local): `http://127.0.0.1:8000`
Interactive OpenAPI Swagger UI: `http://127.0.0.1:8000/docs`

All authenticated routes accept `Authorization: Bearer <JWT>`.

## Authentication (`/api/auth`)
- `POST /api/auth/register/customer` — Register a customer account and profile.
- `POST /api/auth/register/vendor` — Register a vendor user and studio (`pending` unless `auto_approve_vendors=true`).
- `POST /api/auth/login` — Authenticate with email & password, returning JWT.
- `GET /api/auth/me` — Return current user summary and role profile metadata.
- `PUT /api/auth/me/customer-profile` — Update customer profile, budget, city, and notification preferences.
- `POST /api/auth/change-password` — Verify current password and update to a new hashed password.

## Public & Categories (`/api/public`, `/api/categories`)
- `GET /api/health` — Service health probe.
- `GET /api/public/overview` — Marketplace counts and active announcement banner.
- `GET /api/categories` — List all active categories with approved studio counts.
- `GET /api/categories/{slug}` — Retrieve single category details by slug.

## Vendors (`/api/vendors`)
- `GET /api/vendors` — Search & filter approved vendors (`q`, `location`, `category`, `min_budget`, `max_budget`, `min_rating`, `available_date`, `min_experience`, `verified_only`, `featured_only`, `sort`, `page`, `limit`).
- `GET /api/vendors/compare?ids=1,2,3` — Side-by-side detail objects for up to 4 vendors.
- `GET /api/vendors/recently-viewed` — Customer's recently viewed studios.
- `GET /api/vendors/{vendor_id_or_slug}` — Full studio details, packages, services, portfolio, blocked dates, and visible reviews.
- `GET /api/vendors/me/dashboard` *(Vendor)* — KPI metrics and monthly confirmed revenue series.
- `GET /api/vendors/me/profile` / `PUT /api/vendors/me/profile` *(Vendor)* — Manage studio info and categories.
- `POST /api/vendors/me/services`, `PUT`, `DELETE` *(Vendor)* — Manage studio services.
- `POST /api/vendors/me/packages`, `PUT`, `DELETE` *(Vendor)* — Manage tiered packages.
- `POST /api/vendors/me/portfolio` *(Vendor)* — Upload validated image (`JPG/JPEG/PNG/WEBP <= 5MB`).
- `PUT /api/vendors/me/portfolio/{id}/cover`, `DELETE` *(Vendor)* — Set cover or delete image.
- `GET/POST /api/vendors/me/availability`, `POST /range` *(Vendor)* — Manage calendar availability.

## Bookings (`/api/bookings`)
- `POST /api/bookings` *(Customer)* — Submit booking request with live conflict validation.
- `GET /api/bookings/my` *(Customer)* — List customer's bookings with optional `status` filter.
- `GET /api/bookings/vendor` *(Vendor)* — List studio's booking requests.
- `GET /api/bookings/export/csv` *(Authenticated)* — Download role-scoped bookings CSV.
- `GET /api/bookings/{id}/pdf` *(Authenticated)* — Download luxury ReportLab Booking Summary PDF (owner/vendor/admin only).
- `GET /api/bookings/{id}/ics` *(Authenticated)* — Download RFC 5545 iCalendar (`.ics`) event file (owner/vendor/admin only).
- `GET /api/bookings/{id}` — Inspect full booking details & status history.
- `PATCH /api/bookings/{id}/status` *(Vendor/Admin)* — Transition status (`Confirmed`, `Rejected`, `In Progress`, `Completed`).
- `POST /api/bookings/{id}/cancel` *(Customer/Admin)* — Cancel booking and release calendar date.
- `POST /api/bookings/{id}/simulate-payment` *(Customer)* — Record local demo deposit/full payment simulation.

## Quotations (`/api/quotations`)
- `POST /api/quotations/request` *(Customer)* — Request a tailored quotation from a studio.
- `POST /api/quotations` *(Vendor)* — Create & send/draft an itemized quotation with optional add-ons, discount, tax, and expiry.
- `GET /api/quotations/my` *(Customer)* — List quotations received.
- `GET /api/quotations/vendor` *(Vendor)* — List studio's quotations.
- `POST /api/quotations/{id}/send` *(Vendor)* — Send a draft quotation.
- `POST /api/quotations/{id}/respond` *(Customer)* — Accept (selecting optional add-ons, confirming booking) or decline.
- `GET /api/quotations/{id}/pdf` *(Authenticated)* — Download itemized ReportLab Quotation PDF (owner/vendor/admin only).

## Real-Time WebSocket (`/api/ws`)
- `WS /api/ws?token=<JWT>` — Authenticated real-time channel pushing `notification` and `chat_message` JSON events to active clients.

## Interactions (`/api/...`)
- `GET /api/favorites`, `POST /api/favorites/{vendor_id}/toggle` *(Customer)*
- `GET /api/reviews/my`, `GET /api/reviews/vendor`, `POST /api/reviews`, `POST /api/reviews/{id}/reply`
- `GET /api/conversations`, `POST /api/conversations`, `GET /api/conversations/{id}/messages`, `POST /api/conversations/{id}/messages`
- `GET /api/notifications`, `PATCH /api/notifications/{id}/read`, `POST /api/notifications/read-all`
- `POST /api/reports`

## Admin (`/api/admin`)
- `GET /api/admin/dashboard` — Platform KPIs, commission fee simulation, booking status pipeline breakdown, category distribution, booking trends, recent users.
- `GET /api/admin/vendors`, `PATCH /api/admin/vendors/{id}/approval`
- `GET /api/admin/customers`, `PATCH /api/admin/users/{id}/suspend`
- `POST /api/admin/categories`, `PUT /api/admin/categories/{id}`, `DELETE /api/admin/categories/{id}`
- `GET /api/admin/bookings`
- `GET /api/admin/reports`, `PATCH /api/admin/reports/{id}`, `PATCH /api/admin/reviews/{id}/toggle-visibility`
- `GET /api/admin/settings`, `PUT /api/admin/settings`
- `GET /api/admin/export/vendors-csv`
