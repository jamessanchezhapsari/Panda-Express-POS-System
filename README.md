# Project-3 POS System

A modern Point-of-Sale (POS) system built with React, TypeScript, Express, and PostgreSQL. This full-stack application provides a cashier interface, manager dashboard, and authentication system for restaurant operations.

## Tech Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 7
- **Styling**: Tailwind CSS + shadcn/ui components
- **UI Components**: Radix UI primitives
- **Charts**: Recharts
- **Forms**: React Hook Form
- **Notifications**: Sonner (toast notifications)

### Backend
- **Runtime**: Node.js with Express
- **Language**: TypeScript
- **Database**: PostgreSQL
- **Authentication**: JWT with bcrypt
- **Security**: CORS, cookie-parser

## Project Structure

```
project3/
├── dist/                   # Frontend build output (gitignored)
├── server/                 # Backend application
│   ├── dist/              # Compiled backend (gitignored)
│   ├── routes/            # API routes
│   │   └── auth.ts        # Authentication endpoints
│   ├── db.ts             # Database connection
│   ├── env.ts            # Environment configuration
│   ├── index.ts          # Express server entry
│   ├── package.json      # Backend dependencies
│   └── tsconfig.json     # Backend TypeScript config
├── src/                   # Frontend application
│   ├── pages/            # Main application pages
│   │   ├── LoginPage.tsx      # User authentication
│   │   ├── CashierPage.tsx    # POS cashier interface
│   │   └── ManagerPage.tsx    # Manager dashboard
│   ├── components/       # React components
│   │   ├── ui/          # shadcn/ui components
│   │   ├── CartSheet.tsx
│   │   ├── CheckoutForm.tsx
│   │   ├── ComboBuilder.tsx
│   │   └── ...
│   ├── data/            # Static data
│   │   └── products.ts  # Product catalog
│   ├── App.tsx          # Main app with routing
│   └── main.tsx         # React entry point
├── package.json          # Root dependencies & scripts
├── vite.config.ts       # Vite configuration
├── render.yaml          # Render deployment config
└── DEPLOYMENT.md        # Deployment guide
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

### Development

Run both frontend and backend in development mode:
```bash
npm run dev
```

This starts:
- Frontend dev server: `http://localhost:5173`
- Backend API server: `http://localhost:8080`

The Vite dev server automatically proxies `/api/*` requests to the backend.

Alternatively, run them separately:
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

Test the production build locally:
```bash
npm start
```

Visit `http://localhost:8080` (backend serves frontend)

## Deployment

This project is optimized for deployment on **Render** where the Express backend serves the React frontend as a single service.

### Quick Deploy to Render

1. Push your code to GitHub
2. Create a new Web Service on Render
3. Connect your repository
4. Render will auto-detect `render.yaml` and configure everything

**Or manually configure:**
- Build Command: `npm install && npm run build`
- Start Command: `npm start`

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed deployment instructions.

### Environment Variables (Production)

Set these in your Render dashboard:
- `NODE_ENV=production`
- `DATABASE_URL=<your-postgres-url>`
- `AUTH_SECRET=<generate-random-32-char-string>`
- `DB_SSL=true`
- `FRONTEND_ORIGINS=https://your-app.onrender.com`

## Scripts

### Root Package Scripts
- `npm run dev` - Run both frontend and backend in development mode
- `npm run dev:client` - Run only frontend dev server
- `npm run dev:server` - Run only backend dev server
- `npm run build` - Build both frontend and backend for production
- `npm run build:client` - Build only frontend
- `npm run build:server` - Build only backend
- `npm start` - Run production server (serves frontend + API)

### Server Package Scripts (in `/server`)
- `npm run dev` - Run backend with auto-reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Run compiled backend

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
- Path aliases configured (`@/` maps to `src/`)
- Responsive design with Tailwind breakpoints
- Backend uses ES modules (not CommonJS)
- Production: Single server serves both frontend and API
- Development: Separate servers with Vite proxy

## Architecture

### Development Mode
```
Browser → Vite Dev Server (:5173) → Proxy (/api/*) → Express (:8080) → PostgreSQL
```

### Production Mode
```
Browser → Express (:10000) → Static Files (/) or API (/api/*) → PostgreSQL
```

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
