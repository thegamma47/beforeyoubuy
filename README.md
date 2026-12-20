# BeforeYouBuy

### Purchase Regret Simulator — Know the real cost before you buy.

> "Don't just calculate what you pay today. Calculate what owning it will cost tomorrow."

BeforeYouBuy is a full-stack consumer financial decision tool built for the Indian market (INR ₹). It models the **real multi-year cost of owning** electronics, home appliances, vehicles, and everyday equipment — combining purchase price, electricity consumption, maintenance, repairs, accessories, consumables, insurance, financing interest, and resale depreciation into one auditable ledger.

---

## Key Features

- **5-Step Purchase Simulator** — Toggleable running expense categories, financing EMI interest separation, optional inflation adjustment, live side-by-side summary, and editable Indian consumer templates (laptops, smartphones, split AC, washing machine, refrigerator, gaming PC, motorcycle, SUV).
- **Ownership Timeline (1, 2, 3 & 5 Years)** — Interactive Recharts views: Cumulative Net TCO, Annual Operating vs Total Cost, Monthly Average, Expense Breakdown, and Resale Value Curve.
- **Transparent Purchase Risk Analysis (0–100)** — Weighted financial risk score across 8 measurable cost ratios. Inspect every formula, weight, and data completeness percentage.
- **Sensitivity & What-If Studio** — One-at-a-time assumption shocks (electricity tariff, maintenance, repairs, resale, interest rate, usage) plus Optimistic / Realistic / Pessimistic scenario cards.
- **Purchase Scenario Simulator** — Save, compare, and delete alternative product scenarios alongside your original simulation with Recharts comparison charts.
- **Buy vs Rent Comparator** — Full down payment, EMI amortization, annual rent escalation, refundable deposit opportunity cost, and exact break-even month.
- **Standalone Calculators** — Depreciation & Resale (straight-line, declining-balance, custom curve + condition multipliers), Multi-Appliance Electricity Bill Builder, and Cost-per-Use Calculator.
- **Real Expense Tracker (`My Purchases`)** — Convert simulations to real ownership records, log actual maintenance/repairs/bills, flag unexpected expenses, manage maintenance reminders, and compare predicted vs actual spend.
- **Shareable Read-Only Reports & Exports** — Public read-only share links (revocable, zero private account fields leaked), PDF report export, and RFC-4180 CSV export.
- **Auth & Security** — JWT stored in HTTP-only cookies, `bcryptjs` password hashing, Zod request validation, Mongo operator key sanitization, Helmet headers, strict CORS allowlist, rate limiting, and per-user ownership checks on every DB query.
- **Light & Dark Themes** — Crisp neutral financial ledger aesthetic with `tabular-nums` alignment and responsive mobile layouts.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS v4, Radix UI, Recharts, Framer Motion, React Hook Form, Zod, TanStack Query, Zustand, Lucide React, Sonner, jsPDF |
| Backend | Node.js, Express 4, TypeScript, Mongoose 8, MongoDB, Zod, JWT, HTTP-only cookies, bcryptjs, Helmet, express-rate-limit |
| Testing | Vitest, Supertest, `mongodb-memory-server` |
| Calculation Engine | 100% pure, zero-dependency TypeScript shared as a single source of truth between client live previews (`@engine`) and Express backend API |

---

## Architecture Overview

```text
BeforeYouBuy/
├── client/                  # React 19 + Vite frontend
│   └── src/
│       ├── components/      # ui primitives, common, layout shells, simulator charts
│       ├── constants/       # editable Indian consumer templates & presets
│       ├── pages/           # Landing, Auth, Dashboard, Simulator, Tools, Purchases, Settings, Shared
│       ├── services/        # typed REST client
│       ├── store/           # Zustand (theme + auth state)
│       ├── styles/          # Tailwind v4 design tokens
│       └── utils/           # INR formatting, PDF/CSV export
├── server/                  # Express + Mongoose REST API
│   ├── src/
│   │   ├── config/          # Zod env validation + MongoDB/Atlas connector
│   │   ├── modules/calculations/  # SINGLE SOURCE OF TRUTH pure TS financial engines
│   │   ├── models/          # User, Simulation, Scenario, Purchase, Expense, MaintenanceRecord
│   │   ├── validators/      # Zod request schemas
│   │   ├── services/        # business logic & server-side recalculation
│   │   ├── middleware/      # auth, sanitize, validate, centralized error handler
│   │   └── routes/          # Express REST routes
│   └── tests/
│       ├── unit/            # Calculation engine unit tests (19 tests)
│       └── integration/     # Full-stack Supertest + MongoDB tests
├── docs/
│   ├── API.md
│   └── CALCULATIONS.md
├── .env.example
└── package.json             # npm workspaces
```

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Copy `.env.example` to `server/.env` and customize:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/beforeyoubuy
JWT_SECRET=your-random-secret-minimum-32-characters
CLIENT_URL=http://localhost:5173
COOKIE_SAME_SITE=lax
```

> **Note:** In local development, leaving `MONGODB_URI` empty automatically starts a temporary in-memory MongoDB server (`mongodb-memory-server`) so you can run the full stack immediately. In production (`NODE_ENV=production`), `MONGODB_URI` and a strong `JWT_SECRET` are strictly enforced.

### 3. Run Development Servers

```bash
# Run both Express API (:5000) and Vite client (:5173)
npm run dev
```

Or run individually:
```bash
npm run dev:server
npm run dev:client
```

### 4. Testing & Verification

```bash
# Unit tests (all 7 financial calculation engines)
npm run test:unit

# Integration tests (auth, CRUD, isolation, share links, dashboard on MongoDB)
npm run test:integration

# Full test suite
npm test

# Type-check both workspaces
npm run typecheck

# Production build
npm run build
```

---

## Deployment

### Frontend (Vercel)
- Deploy from the monorepo root with build command `npm run build -w client` and output directory `client/dist`.
- Set `VITE_API_URL` to your deployed backend URL (e.g. `https://api.yourdomain.com/api`).

### Backend (Render / Railway / Fly.io)
- Build command: `npm run build -w server`
- Start command: `npm run start -w server`
- Set `NODE_ENV=production`, `MONGODB_URI` (MongoDB Atlas), `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), and `COOKIE_SAME_SITE=none` when frontend and backend live on different domains over HTTPS.

---

## Documentation

- [API Reference](docs/API.md)
- [Calculation Methodology](docs/CALCULATIONS.md)
