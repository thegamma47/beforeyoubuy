# BeforeYouBuy — REST API Reference

Base URL: `/api`

All responses follow a consistent envelope:
- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details"?: [...] } }`

Authentication uses an **HTTP-only cookie** (`byb_token`) set on register/login (also accepts `Authorization: Bearer <token>`).

## Health
- `GET /api/health` — API health check.

## Authentication (`/api/auth`)
- `POST /register` — Create user account (`name`, `email`, `password`).
- `POST /login` — Authenticate and set HTTP-only JWT cookie.
- `POST /logout` — Clear authentication cookie.
- `GET /me` *(auth)* — Current user profile & preferences.
- `PUT /me` *(auth)* — Update name, city, default electricity tariff, monthly income, inflation default, or theme.
- `POST /forgot-password` — Password reset token workflow architecture.
- `POST /reset-password` — Reset password using valid token.

## Calculations (`/api/calculations`) — Stateless, no auth required
- `POST /ownership` — Total Cost of Ownership + timeline + Purchase Risk Analysis.
- `POST /depreciation` — Straight-line, declining-balance, and custom curve comparison.
- `POST /electricity` — Multi-appliance kWh and INR cost breakdown.
- `POST /cost-per-use` — Cost per use and break-even target uses.
- `POST /buy-vs-rent` — Buy vs Rent EMI/deposit/escalation comparator with break-even detection.
- `POST /regret-analysis` — Transparent weighted 0–100 financial risk score.
- `POST /sensitivity` — Tornado sensitivity shocks & Optimistic/Realistic/Pessimistic scenarios.

## Simulations (`/api/simulations`)
- `GET /shared/:shareId` — Public read-only shared simulation (zero private account fields).
- `POST /` *(auth)* — Save simulation (always recalculated server-side).
- `GET /` *(auth)* — List simulations (`search`, `category`, `status`, `sortBy`, `sortOrder`, `page`, `limit`).
- `GET /:id` *(auth)* — Retrieve single simulation owned by user.
- `PUT /:id` *(auth)* — Update & server-side recalculate simulation.
- `DELETE /:id` *(auth)* — Delete simulation and associated scenarios.
- `POST /:id/duplicate` *(auth)* — Duplicate simulation as draft copy.
- `POST /:id/share` *(auth)* — Enable/create shareable public link.
- `DELETE /:id/share` *(auth)* — Revoke public share link.

## Scenarios (`/api/scenarios`) *(all auth)*
- `POST /` — Create comparison scenario linked to a simulation.
- `GET /:simulationId` — List scenarios for a simulation.
- `PUT /:id` — Update scenario & recompute results.
- `DELETE /:id` — Delete scenario.

## Purchases & Maintenance (`/api/purchases`) *(all auth)*
- `POST /` — Create ownership tracker (optionally linked to a `simulationId`).
- `GET /` — List purchases with aggregated actual spend & estimate variance.
- `GET /:id` — Purchase detail, expenses, maintenance reminders, category breakdown.
- `PUT /:id` — Update purchase status, sale price, or notes.
- `DELETE /:id` — Delete purchase plus linked expenses & reminders.
- `GET /maintenance/all` — List all maintenance reminders.
- `POST /maintenance` — Create maintenance reminder.
- `PUT /maintenance/:recordId` — Update/complete maintenance reminder.
- `DELETE /maintenance/:recordId` — Delete reminder.

## Expenses (`/api/expenses`) *(all auth)*
- `POST /` — Log actual expense against a purchase.
- `GET /` — List expenses (`?purchaseId=...`).
- `PUT /:id` — Update expense.
- `DELETE /:id` — Delete expense.

## Dashboard (`/api/dashboard`) *(all auth)*
- `GET /overview` — KPIs, recent simulations, upcoming reminders, sticker-vs-TCO chart data.
- `GET /recent` — Recent simulation & expense activity.
- `GET /expenses` — Expense totals by category & last 6 months.
