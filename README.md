# Project-3 POS System

A full-stack restaurant Point-of-Sale with cashier, kiosk, manager, and kitchen views built on React, TypeScript, Express, and PostgreSQL.

## What You Get
- Cashier station for menu browsing, cart, checkout, and order history
- Self-service kiosk with loyalty points, Google sign-in support, and a live weather widget
- Manager dashboard for reports, menu/inventory/employee management, kiosk management, and premium item controls
- Kitchen display with real-time order queue via WebSockets
- Accessibility suite (contrast, color-blind palette, text sizing, TTS, keyboard navigation)
- Security: JWT auth, role-based access, cookie/session hardening, session timeout handling

## Tech & Architecture
- **Frontend (`/client`)**: React 18 + TypeScript, Vite 7, Tailwind + shadcn/ui (Radix primitives), Recharts, React Hook Form
- **Backend (`/server`)**: Express 5 + TypeScript, PostgreSQL (pg), JWT auth, bcrypt, cookie-parser, CORS, WebSockets for live updates
- **Deployment model**: Two services (static frontend + Node API); database is PostgreSQL. Render blueprint provided in `render.yaml`.

## Project Layout
```
project3/
├── client/          # React app (components, pages, contexts, hooks, assets)
├── server/          # Express API (routes, middleware, db, ws, env)
├── datascript/      # Python helpers to create/seed sample database
├── docs/            # Sprint tables and backlog CSVs
├── public/, dist/   # Vite public assets and build output
├── render.yaml      # Render blueprint (frontend + backend services)
└── package.json     # Root scripts to run/build both sides
```

## Prerequisites
- Node.js 18+
- npm
- PostgreSQL (local or hosted)
- Python 3.10+ (optional, for the seeding scripts)

## Environment Variables

### Frontend (`.env` in repo root, see `.env.example`)
```
VITE_API_URL=http://localhost:8080
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

### Backend (`server/.env`)
```
DATABASE_URL=postgres://user:pass@host:port/dbname
AUTH_SECRET=change-me
FRONTEND_ORIGINS=http://localhost:5173
GOOGLE_CLIENT_ID=your-google-oauth-client-id
GOOGLE_API_KEY=your-google-translate-api-key
DB_SSL=false        # true when using managed Postgres with SSL
PORT=8080
NODE_ENV=development
```
Notes:
- `GOOGLE_API_KEY` is required for the translate route; omit to disable translation.
- `FRONTEND_ORIGINS` accepts a comma-separated list for CORS and cookie support.

## Install & Run (Local)
1) Install dependencies
```bash
npm install
npm install --prefix server
```

2) Configure env files
```bash
cp .env.example .env          # frontend env
# create server/.env using the keys above
```

3) Start dev servers (concurrently)
```bash
npm run dev
# frontend: http://localhost:5173
# backend:  http://localhost:8080
```

Or run separately:
```bash
npm run dev:client   # Vite
npm run dev:server   # Express
```

## Database Seeding (optional)
The `datascript` helpers create tables and sample data. Update `datascript/constants.py` `auth_string` to match your Postgres connection before running.

```bash
pip install psycopg2-binary faker
python -m datascript.generate_tables           # base schema + seed data
python -m datascript.sql_script generate       # optional: generate 1 year of sales data
python -m datascript.sql_script load           # load generated sales data
```

## Build & Production Preview
```bash
npm run build               # builds frontend to /dist and backend to /server/dist
npm run start:server        # runs compiled backend (ensure you built first)
# serve frontend from /dist with any static file server, e.g.:
npx serve dist
```

## Authentication Notes
- Cashier/employee login uses a 6-digit PIN (configure employees/PINs via manager dashboard or seed data).
- Customer login supports email/password and Google sign-in (`VITE_GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_ID`).

## Manager Reports
- Manager dashboard includes X/Z reports, Sales by Day/Item, Product Use, Restock History, **Top Items**, and **Cash Totals** (by employee).
- Cash totals require cash-tendered orders; Top Items and reports use date-range filters in the dashboard.

## Kiosk & Rewards
- Rewards sheet supports free Bowl or Crab Rangoon redemptions when point thresholds are met.
- Seasonal upsell/idle promos are TTS-aware: single-click to hear, double-click to act when TTS is enabled.
- Accessibility: TTS, high contrast, color-blind palette, text sizing, keyboard navigation, focus-visible defaults.

## Documentation (/docs)
- Generate docs for all TS/TSX (client + server): `npm run docs` → `client/public/docs/index.html`, served at `/docs` in the app.
- New-dev aids in the docs UI:
  - Search box + category filter (components/contexts/hooks/utils/pages/routes/server)
  - “Hide UI primitives” toggle to remove shadcn/Radix wrappers
  - File sections surface `@fileoverview` and include a “Copy path” button to jump to source
  - Sidebar glossary (kiosk, POS, rewards, TTS, etc.)

## Deployment (Render)
- Two services defined in `render.yaml`:
  - `pos-system-client` (static) → build `npm install && npm run build:client`, publish `dist`
  - `pos-system-api` (web) → build `npm install && npm run build`, start `npm start`
- Set env vars:
  - Frontend: `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`
  - Backend: `DATABASE_URL`, `AUTH_SECRET`, `FRONTEND_ORIGINS`, `GOOGLE_CLIENT_ID`, `GOOGLE_API_KEY`, `DB_SSL=true`
- After deploy, set `VITE_API_URL` to the backend URL and `FRONTEND_ORIGINS` to the frontend URL, then redeploy.

## API Highlights (base: `/api`)
- `auth` – employee login/logout/me
- `customer` – customer login/register/logout/me, Google client id
- `menu-items` – CRUD + ingredients
- `combo-types` – combo definitions
- `order` – create/update/status/recent/unfinished
- `kitchen` / `kitchen-status` – queue + heartbeats for the kitchen display
- `kiosk` – kiosk menu/combos/orders, seasonal items
- `kiosk-management` – kiosk CRUD/status/heartbeat (manager/admin)
- `inventory` – items, quantities, restock history
- `manager` – reports (X/Z/Product Use/Top Items/Sales), employees
- `premium-settings` – mark entrees premium and set charges (manager/admin)
- `system-settings` – weather location defaults and geocoding search
- `weather` – Open-Meteo powered widget data
- `translate` – Google Translate batch endpoint (requires `GOOGLE_API_KEY`)

## Troubleshooting
- Frontend cannot reach API: check `VITE_API_URL`, backend running on 8080, and `FRONTEND_ORIGINS` includes the frontend origin.
- CORS/cookies issues: ensure `FRONTEND_ORIGINS` matches the exact scheme/host and HTTPS is used in production.
- Build errors: reinstall deps (`rm -rf node_modules server/node_modules && npm install && npm install --prefix server`).
- DB SSL errors on hosted Postgres: set `DB_SSL=true` in `server/.env`.
- Translation errors: set `GOOGLE_API_KEY`; weather/geocode calls require outbound network access in your environment.

## License
This project is part of CSCE 331 coursework.
