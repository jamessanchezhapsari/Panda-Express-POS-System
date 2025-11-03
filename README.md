# Project-3 POS System

A modern Point-of-Sale (POS) system built with React, TypeScript, Express, and PostgreSQL. This full-stack application provides a cashier interface, manager dashboard, and authentication system for restaurant operations.

## Architecture

**Two-Service Deployment:**
- **Frontend**: Static site (React + Vite) deployed separately
- **Backend**: API server (Express + TypeScript) deployed separately
- **Database**: PostgreSQL

## Tech Stack

### Frontend (`/client`)
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS + shadcn/ui components
- **UI Components**: Radix UI primitives
- **Charts**: Recharts
- **Forms**: React Hook Form

### Backend (`/server`)
- **Runtime**: Node.js with Express
- **Language**: TypeScript
- **Database**: PostgreSQL with pg driver
- **Authentication**: JWT with bcrypt
- **Security**: CORS, cookie-parser

## Project Structure

```
project3/
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── data/          # Static data
│   │   ├── App.tsx        # Main app component
│   │   ├── main.tsx       # React entry point
│   │   └── config.ts      # API configuration
│   └── ...
├── server/                 # Backend Express application
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── index.ts       # Express server entry
│   │   ├── db.ts          # Database connection
│   │   └── env.ts         # Environment configuration
│   ├── package.json       # Backend dependencies
│   └── tsconfig.json      # Backend TypeScript config
├── package.json            # Root dependencies & scripts
├── vite.config.ts         # Vite configuration
└── render.yaml            # Render deployment config (2 services)
```

## Features

### Cashier Interface
- User login with JWT authentication
- Role-based access control (cashier/manager)
- Browse menu items with product cards
- Add items to cart with quantity selection
- Combo meal builder for customizable orders
- Real-time cart updates and total calculation
- Checkout with customer details form
- Order history tracking

### Manager Dashboard
- View all orders and sales analytics
- Daily sales reporting with charts
- Reset daily sales functionality
- Order management and tracking
- User management

### API Features
- RESTful API endpoints
- JWT-based authentication
- Secure session management with HTTP-only cookies
- PostgreSQL database integration
- CORS protection

## Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn
- PostgreSQL database

### Installation

1. Clone the repository:
```bash
git clone https://github.com/CSCE-331-Fall-25/Project-3-CSCE331.git
cd project3
```

2. Install dependencies (both root and server):
```bash
npm install
cd server && npm install && cd ..
```

3. Set up environment variables:
```bash
cp .env.example server/.env
# Edit server/.env with your database credentials and secrets
```

4. Set up your PostgreSQL database and update `DATABASE_URL` in `server/.env`

## Development

Run both frontend and backend in development mode:

```bash
# Start both services
npm run dev
```

This starts:
- **Frontend**: `http://localhost:5173` (Vite dev server)
- **Backend**: `http://localhost:8080` (Express API)

The Vite dev server automatically proxies `/api/*` requests to the backend.

### Run Separately

```bash
# Terminal 1 - Frontend
npm run dev:client

# Terminal 2 - Backend
npm run dev:server
```

### Build

Build for production:
```bash
npm run build
```

This will:
1. Build the React frontend to `/dist`
2. Compile the TypeScript backend to `/server/dist`

### Run Production Build Locally

Test production builds locally:

**Backend:**
```bash
cd server
npm run build
npm start
```

**Frontend:**
```bash
npm run build:client
# Serve the dist folder with any static server
npx serve dist
```

## Deployment

This project is configured for **two separate services** on Render:
1. **Frontend**: Static Site (Vite build)
2. **Backend**: Web Service (Express API)

### Quick Deploy to Render

1. Push your code to GitHub on the `deploy-test` branch
2. Go to [Render Dashboard](https://dashboard.render.com/)
3. Click "New" → "Blueprint"
4. Connect your repository and select the `deploy-test` branch
5. Render will auto-detect `render.yaml` and create both services
6. **After deployment completes:**
   - Copy the backend URL (e.g., `https://pos-system-api-xyz.onrender.com`)
   - Go to frontend service → Environment → Add `VITE_API_URL` with the backend URL
   - Copy the frontend URL (e.g., `https://pos-system-client.onrender.com`)
   - Go to backend service → Environment → Add `FRONTEND_ORIGINS` with the frontend URL
   - Manually redeploy both services for changes to take effect

### Environment Variables

**Backend Service (`pos-system-api`):**
- `DATABASE_URL` - Your PostgreSQL connection string (from Render database)
- `AUTH_SECRET` - Auto-generated secure token
- `FRONTEND_ORIGINS` - **MANUALLY SET** to your frontend URL (e.g., `https://pos-system-client.onrender.com`)
- `DB_SSL` - Set to `true` for Render PostgreSQL
- `NODE_ENV` - Set to `production`
- `PORT` - Auto-set by Render

**Frontend Service (`pos-system-client`):**
- `VITE_API_URL` - **MANUALLY SET** to your backend URL (e.g., `https://pos-system-api-ss41.onrender.com`)

> **Note**: After deploying both services, get their URLs from Render dashboard and manually set `VITE_API_URL` and `FRONTEND_ORIGINS`.

### Manual Setup (Alternative)

**Backend:**
1. Create a new Web Service
2. Root Directory: `server`
3. Build Command: `npm install && npm run build`
4. Start Command: `npm start`
5. Add environment variables (see list above)
   - Most importantly: `DATABASE_URL` and `FRONTEND_ORIGINS`

**Frontend:**
1. Create a new Static Site
2. Build Command: `npm install && npm run build:client`
3. Publish Directory: `dist`
4. Add environment variable: `VITE_API_URL` (your backend URL)
5. Add rewrite rule: `/*` → `/index.html`

## Scripts

### Root Package Scripts
- `npm run dev` - Run both frontend and backend in development mode
- `npm run dev:client` - Run only frontend dev server (port 5173)
- `npm run dev:server` - Run only backend dev server (port 8080)
- `npm run build` - Build both frontend and backend for production
- `npm run build:client` - Build only frontend (outputs to /dist)
- `npm run build:server` - Build only backend (compiles TypeScript)

### Server Package Scripts (in `/server`)
- `npm run dev` - Run backend with auto-reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Run compiled backend (for production)

## Key Dependencies

### Frontend
- **React 18** with TypeScript 5
- **Vite 7** for fast development and optimized builds
- **Tailwind CSS** with custom animations
- **Radix UI** for accessible component primitives
- **Recharts** for analytics visualization
- **Lucide React** for icons

### Backend
- **Express 5** web framework
- **PostgreSQL** database with pg driver
- **JWT** for authentication tokens
- **bcrypt** for password hashing
- **TypeScript** for type safety

## Development Notes

- TypeScript strict mode enabled for type safety
- ESLint configured for code quality
- Vite with HMR (Hot Module Replacement) for fast development
- Path aliases configured (`@/` maps to `client/`)
- Responsive design with Tailwind breakpoints
- Backend uses ES modules (not CommonJS)
- **Production**: Two separate services (Frontend static site + Backend API)
- **Development**: Separate servers with Vite proxy for API calls

## Architecture

### Development Mode
```
Browser → Vite Dev Server (:5173) → Proxy (/api/*) → Express (:8080) → PostgreSQL
```

### Production Mode (Two Separate Services)
```
Browser → Render Static Site (Frontend)
            ↓ (Static files: HTML, CSS, JS)
          User's Browser
            ↓ (API Requests with credentials)
          Render Web Service (Backend API) → PostgreSQL
```

The frontend and backend communicate via CORS-enabled API calls with cookie-based authentication.

## API Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- (Additional endpoints in `/server/routes/`)

## Contributing

1. Create a feature branch
2. Make your changes
3. Test locally with `npm run build && npm start`
4. Submit a pull request

## Troubleshooting

**Frontend can't reach API in development:**
- Ensure backend is running on port 8080
- Check Vite proxy configuration in `vite.config.ts`

**Build fails:**
- Clear node_modules: `rm -rf node_modules server/node_modules`
- Reinstall: `npm install && cd server && npm install`

**Production server issues:**
- Check environment variables are set
- Verify DATABASE_URL is correct
- Ensure DB_SSL matches your database configuration

See [DEPLOYMENT.md](./DEPLOYMENT.md) for production-specific troubleshooting.

## License

This project is part of CSCE 331 coursework.
