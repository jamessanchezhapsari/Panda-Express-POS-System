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
├── client/                     # Frontend React application
│   ├── components/             # React components
│   │   ├── ui/                # shadcn/ui components
│   │   ├── kiosk/             # Kiosk-specific components
│   │   ├── figma/             # Figma design components
│   │   ├── CartSheet.tsx      # Shopping cart
│   │   ├── CashierLogin.tsx   # Cashier authentication
│   │   ├── CheckoutForm.tsx   # Order checkout
│   │   ├── ComboBuilder.tsx   # Combo meal builder
│   │   ├── CurrentOrder.tsx   # Current order display
│   │   ├── InventoryManagement.tsx   # Inventory management UI
│   │   ├── ManagerDashboard.tsx      # Manager dashboard with reports
│   │   ├── MenuItemManagement.tsx    # Menu item CRUD
│   │   └── POSMenuButton.tsx         # POS menu buttons
│   ├── contexts/              # React contexts
│   │   ├── AccessibilityContext.tsx  # Accessibility settings state
│   │   ├── AuthContext.tsx           # Authentication state
│   │   ├── CustomerContext.tsx       # Customer session & loyalty points
│   │   ├── KioskStatusContext.tsx    # Kiosk status tracking
│   │   ├── KitchenStatusContext.tsx  # Kitchen status tracking
│   │   ├── LanguageContext.tsx       # Multi-language support
│   │   ├── OrderContext.tsx          # Order management state
│   │   └── TextToSpeechContext.tsx   # Text-to-speech accessibility
│   ├── hooks/                 # Custom React hooks
│   │   ├── useKeyboardNavigation.ts  # Keyboard navigation utilities
│   │   ├── useManagerWebSocket.ts    # Real-time dashboard updates
│   │   ├── useSessionTimeout.ts      # Session timeout handling
│   │   └── useTTSButton.ts           # Text-to-speech button hook
│   ├── pages/                 # Page components
│   │   ├── CashierPage.tsx    # Cashier interface
│   │   ├── KioskFlowManager.tsx   # Kiosk flow controller
│   │   ├── KioskHomePage.tsx      # Kiosk home screen
│   │   ├── LoginPage.tsx          # Login screen
│   │   └── ManagerPage.tsx        # Manager dashboard page
│   ├── utils/                 # Utility functions
│   │   └── menuImages.ts      # Menu image mappings
│   ├── assets/                # Static assets (images, etc.)
│   ├── App.tsx                # Main app component
│   ├── main.tsx               # React entry point
│   ├── config.ts              # API endpoints configuration
│   ├── types.ts               # TypeScript type definitions
│   └── globals.css            # Global styles
├── server/                    # Backend Express application
│   ├── src/
│   │   ├── routes/           # API route handlers
│   │   │   └── manager.ts    # Manager endpoints (reports, employees, analytics)
│   │   ├── middleware/       # Express middleware
│   │   │   └── auth.ts       # JWT authentication
│   │   ├── index.ts          # Express server entry
│   │   ├── db.ts             # PostgreSQL connection pool
│   │   ├── env.ts            # Environment configuration
│   │   ├── ws.ts             # WebSocket server for real-time updates
│   │   └── types.ts          # TypeScript interfaces
│   ├── package.json          # Backend dependencies
│   └── tsconfig.json         # Backend TypeScript config
├── datascript/               # Database generation scripts
│   ├── generate_tables.py    # Generate SQL tables
│   ├── sql_script.py         # SQL generation utilities
│   └── constants.py          # Database constants
├── package.json              # Root dependencies & scripts
├── vite.config.ts           # Vite configuration
├── tailwind.config.js       # Tailwind CSS configuration
└── render.yaml              # Render deployment config (2 services)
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
- **Reports Tab:**
  - X-Report: Daily sales by hour (current day)
  - Z-Report: End-of-day report with reset functionality
  - Product Usage Report: Ingredient usage and restock indicators
  - Top Items Report: Top 50 selling menu items
  - Sales by Day: Historical daily revenue
  - Sales by Item: Revenue breakdown by menu item
- **Employees Tab:**
  - View all employees with roles
  - Add new employees
  - Update employee roles
  - Delete employees
- **Menu Management:**
  - Add/edit/delete menu items
  - Manage pricing and availability
- **Inventory Management:**
  - Track ingredient quantities
  - Monitor restock levels
  - Update inventory counts
- **Order History:**
  - View all orders
  - Filter and search orders
  - Analytics and charts

### Kiosk Features
- **Customer Login & Rewards:**
  - Customer authentication via email/password
  - Earn points on orders (calculated on pre-tax subtotal)
  - Points display on home page
- **Reactive Weather Widget:**
  - Real-time weather display for College Station, TX
  - Weather icons that change based on conditions (sunny, cloudy, rainy, snowy, etc.)
  - Temperature toggle button - Click to switch between Celsius (°C) and Fahrenheit (°F)
  - Automatic locale detection - Defaults to °F for US/US territories, °C for other regions
  - User preference persistence via localStorage
  - Available on both idle page and ordering page
  - Updates weather data every 10 minutes
  - Smooth animations and responsive design

### Kitchen Display System
- **Real-time Order Queue:**
  - Live display of pending orders with WebSocket updates
  - Order age indicators (green <5min, yellow <15min, red >15min)
  - Visual queue management with order timestamps
  - Customer name display when available
- **Order Management:**
  - Mark orders as completed with one-click action
  - Automatic order removal from queue upon completion
  - Order details including combo items and quantities
  - Responsive grid layout for multiple orders
- **Authentication:**
  - Role-based access for cooks and managers
  - Login required before accessing kitchen view
  - Auth verification on protected routes

### Accessibility Features
- **High Contrast Mode:**
  - Toggle for increased color contrast (WCAG 4.5:1 ratio)
  - Persists to localStorage
- **Color Blind Mode:**
  - Color-blind-friendly palette option
  - Non-color indicators for status
- **Text Size Controls:**
  - Normal, Large, Extra Large options
  - Dynamic text scaling across UI
- **Keyboard Navigation:**
  - `useKeyboardNavigation` hook with arrow keys, Enter/Space support
  - `useFocusTrap` hook for modal focus management
  - `useGridNavigation` hook for 2D grid navigation
  - `useSkipLink` hook for skip-to-content links
- **Text-to-Speech:**
  - Built-in speech synthesis via Web Speech API
  - Multi-language TTS support
  - `useTTSButton` hook for button announcements
- **Screen Reader Support:**
  - ARIA labels on interactive elements
  - Semantic HTML structure
  - Live regions for dynamic content

### Security Features
- **Kiosk Management System:**
  - CRUD operations for kiosks from manager dashboard
  - Status tracking (active/locked/maintenance/offline)
  - Heartbeat endpoint for ping tracking
  - Real-time status via WebSocket
- **Session Timeout & Token Management:**
  - 15-minute JWT expiration
  - Token refresh endpoint
  - Client-side inactivity detection (14-minute warning)
  - Session expiring/expired notifications
- **Role-Based Access Control (RBAC):**
  - `requireAuth` middleware on all sensitive routes
  - Roles: admin, manager, cashier, cook
  - Protected manager routes, inventory writes, order operations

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

3. Install weather widget dependencies:

The reactive weather widget requires additional packages:

**Backend:**
```bash
cd server
npm install node-fetch
npm install --save-dev @types/node-fetch
cd ..
```

**Frontend:**
The weather widget uses Lucide React icons, which should already be installed. If not:
```bash
npm install lucide-react
```

4. Set up environment variables:
```bash
cp .env.example server/.env
# Edit server/.env with your database credentials and secrets
```

4. Set up your PostgreSQL database and update `DATABASE_URL` in `server/.env`

## Database Setup

This project includes Python scripts to generate and populate the database with sample data.

### Prerequisites
- Python 3.10+
- PostgreSQL database connection

### Setup Database

1. Install Python dependencies:
```bash
pip install psycopg2-binary faker
```

2. Generate base tables and seed data:
```bash
python -m datascript.generate_tables
```

3. Generate 1-year of sales data (optional, for testing reports):
```bash
python -m datascript.sql_script generate
python -m datascript.sql_script load
```

The database will be populated with:
- Base tables (customers, employees, menu items, inventory, etc.)
- Sample customer and employee data
- Menu items and combos
- Historical sales data (if generated)
- All timestamps in Central Time (America/Chicago)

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
   - Add `VITE_GOOGLE_CLIENT_ID` with your OAuth client ID so Google Sign-In loads on the kiosk
   - Copy the frontend URL (e.g., `https://pos-system-client.onrender.com`)
   - Go to backend service → Environment → Add `FRONTEND_ORIGINS` with the frontend URL
   - Add `GOOGLE_CLIENT_ID` with the same OAuth client ID so the backend can verify Google tokens
   - Manually redeploy both services for changes to take effect

### Environment Variables

**Backend Service (`pos-system-api`):**
- `DATABASE_URL` - Your PostgreSQL connection string (from Render database)
- `AUTH_SECRET` - Auto-generated secure token
- `FRONTEND_ORIGINS` - **MANUALLY SET** to your frontend URL (e.g., `https://pos-system-client.onrender.com`)
- `GOOGLE_CLIENT_ID` - Your Google OAuth web client ID (must match the frontend)
- `DB_SSL` - Set to `true` for Render PostgreSQL
- `NODE_ENV` - Set to `production`
- `PORT` - Auto-set by Render

**Frontend Service (`pos-system-client`):**
- `VITE_API_URL` - **MANUALLY SET** to your backend URL (e.g., `https://pos-system-api-ss41.onrender.com`)
- `VITE_GOOGLE_CLIENT_ID` - Optional; if omitted the frontend fetches the ID from the backend's `GOOGLE_CLIENT_ID` at runtime, but setting it avoids the extra request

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

### Authentication (`/api/auth/*`)
- `POST /api/auth/login` - Employee login (cashier/manager)
- `POST /api/auth/logout` - Employee logout
- `GET /api/auth/me` - Get current employee user

### Customer Authentication (`/api/customer/*`)
- `POST /api/customer/login` - Customer login with email/password
- `GET /api/customer/google-client-id` - Get Google OAuth client ID
- `POST /api/customer/login/google` - Customer login with Google OAuth
- `POST /api/customer/logout` - Customer logout
- `GET /api/customer/me` - Get current customer user

### Kiosk Management (`/api/kiosk/*` and `/api/kiosks/*`)
- `GET /api/kiosk/menu` - Get available menu items for kiosk
- `GET /api/kiosk/combos` - Get combo types for kiosk
- `POST /api/kiosk/orders` - Create kiosk order
- `GET /api/kiosks` - Get all kiosks (manager/admin)
- `POST /api/kiosks` - Create new kiosk (manager/admin)
- `PATCH /api/kiosks/:id/status` - Update kiosk status (manager/admin)
- `DELETE /api/kiosks/:id` - Delete kiosk (manager/admin)
- `POST /api/kiosks/:id/heartbeat` - Kiosk heartbeat ping

### Kitchen (`/api/kitchen/*`)
- `GET /api/kitchen/verify` - Verify kitchen access authorization
- `GET /api/kitchen/orders` - Get pending orders for kitchen display
- `PATCH /api/kitchen/orders/:id/complete` - Mark order as completed

### Orders (`/api/order/*`)
- `POST /api/order` - Create new order (cashier)
- `GET /api/order/unfinished` - Get unfinished orders (kitchen display)
- `GET /api/order/recent/:limit` - Get recent orders
- `PATCH /api/order/:id/status` - Update order status
- `GET /api/order/:id` - Get order by ID

### Manager Routes (`/api/manager/*`)
- `GET /api/manager/productuse` - Get ingredient usage report
- `GET /api/manager/topitems` - Get top 50 selling items
- `GET /api/manager/xreport` - Get current day sales by hour
- `GET /api/manager/zreport` - Get end-of-day report (with optional reset)
- `GET /api/manager/employees` - Get all employees
- `POST /api/manager/employee/insert` - Add new employee
- `PATCH /api/manager/employee/:id/role` - Update employee role
- `DELETE /api/manager/employee/:id/delete` - Delete employee
- `GET /api/manager/sales/day` - Get sales by day
- `GET /api/manager/sales/item` - Get sales by item

### Menu Items (`/api/menu-items/*`)
- `GET /api/menu-items` - Get all menu items
- `GET /api/menu-items/:id` - Get menu item by ID
- `POST /api/menu-items` - Add menu item (manager/admin)
- `PATCH /api/menu-items/:id/price` - Update menu item price (manager/admin)
- `DELETE /api/menu-items/:id` - Delete menu item (manager/admin)
- `PATCH /api/menu-items/:id/ingredients` - Edit menu item ingredients (manager/admin)
- `GET /api/menu-items/:id/ingredients` - Get ingredients for menu item

### Inventory (`/api/inventory/*`)
- `GET /api/inventory` - Get all inventory items
- `GET /api/inventory/:id` - Get inventory item by ID
- `POST /api/inventory` - Add inventory item
- `PATCH /api/inventory/:id/quantity` - Update inventory quantity
- `DELETE /api/inventory/:id` - Delete inventory item
- `GET /api/inventory/restock-history/:limit` - Get restock history

### Combo Types (`/api/combo-types/*`)
- `GET /api/combo-types` - Get all combo types

### Weather (`/api/weather`)
- `GET /api/weather` - Get current weather data for College Station, TX
  - **Query Parameters** (optional):
    - `lat` - Latitude (default: 30.6280 for College Station)
    - `lon` - Longitude (default: -96.3344 for College Station)
  - **Response:**
    ```json
    {
      "temperature": 72.5,
      "weathercode": 0,
      "condition": "Sunny"
    }
    ```
  - Uses Open-Meteo API for weather data

### Translation (`/api/translate/*`)
- `POST /api/translate/batch` - Batch translate texts using Google Translate API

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
