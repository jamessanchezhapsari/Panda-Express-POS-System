# Deployment Guide for Render

This project is configured to deploy as a single service on Render, where the Express backend serves the React frontend.

## Architecture

- **Frontend**: React + Vite (built to `/dist`)
- **Backend**: Express + TypeScript (compiled to `/server/dist`)
- **Production**: Backend serves static frontend files and handles API routes

## Prerequisites

1. A Render account
2. A PostgreSQL database (can be created on Render)
3. Push your code to GitHub/GitLab

## Deployment Steps

### 1. Automatic Deployment (Recommended)

The project includes a `render.yaml` file for automatic deployment:

1. Go to [Render Dashboard](https://dashboard.render.com/)
2. Click "New" → "Blueprint"
3. Connect your repository
4. Render will automatically detect `render.yaml` and create the service

### 2. Manual Deployment

Alternatively, create a Web Service manually:

1. Go to Render Dashboard
2. Click "New" → "Web Service"
3. Connect your repository
4. Configure:
   - **Name**: pos-system (or your preferred name)
   - **Environment**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Branch**: main (or your default branch)

### 3. Environment Variables

Set these in Render Dashboard (Environment tab):

**Required:**
- `NODE_ENV`: `production`
- `DATABASE_URL`: Your PostgreSQL connection string
- `AUTH_SECRET`: Generate a strong random string (32+ characters)
- `DB_SSL`: `true` (for Render PostgreSQL)

**Optional:**
- `PORT`: Render sets this automatically (default: 10000)
- `FRONTEND_ORIGINS`: Your Render URL (e.g., `https://your-app.onrender.com`)

### 4. Database Setup

If using Render PostgreSQL:

1. Create a PostgreSQL database on Render
2. Copy the "External Database URL"
3. Set it as the `DATABASE_URL` environment variable
4. Ensure `DB_SSL=true` is set

## Local Development

Run both frontend and backend in development mode:

```bash
# Install dependencies
npm install

# Run development servers (frontend on :5173, backend on :8080)
npm run dev
```

The Vite dev server will proxy API requests to the backend.

## Build Locally

Test the production build locally:

```bash
# Build both frontend and backend
npm run build

# Start the production server
npm start
```

Visit `http://localhost:8080` to see the production build.

## Project Structure

```
project3/
├── dist/                    # Frontend build output (served by Express)
├── server/
│   ├── dist/               # Backend build output
│   ├── index.ts            # Express server (serves frontend in production)
│   ├── package.json        # Backend dependencies
│   └── tsconfig.json       # Backend TypeScript config
├── src/                    # Frontend source
├── package.json            # Root package.json with build scripts
├── vite.config.ts          # Vite config with proxy
└── render.yaml             # Render deployment config
```

## How It Works

1. **Build Process**:
   - `npm run build:client` → Builds React app to `/dist`
   - `npm run build:server` → Compiles TypeScript backend to `/server/dist`

2. **Production Server**:
   - Express listens on PORT (default 10000 on Render)
   - API routes under `/api/*` handled by Express
   - All other routes serve `dist/index.html` (client-side routing)
   - Static assets (JS, CSS, images) served from `/dist`

3. **Development Mode**:
   - Vite dev server runs on port 5173
   - Express dev server runs on port 8080
   - Vite proxies `/api/*` requests to Express

## Troubleshooting

### Build Fails
- Ensure all dependencies are in `package.json`, not just `devDependencies`
- Check build logs for TypeScript errors

### 404 on Page Refresh
- The Express server catches all non-API routes and serves `index.html`
- Ensure `server/index.ts` has the catch-all route: `app.get("*", ...)`

### API Requests Fail
- Check `FRONTEND_ORIGINS` includes your Render URL
- Verify CORS is configured correctly
- Check database connection string

### Database Connection Fails
- Ensure `DB_SSL=true` for Render PostgreSQL
- Verify `DATABASE_URL` format is correct
- Check database is running and accessible

## Updating the Deployment

Push to your connected branch (e.g., `main`):

```bash
git add .
git commit -m "Update deployment"
git push origin main
```

Render will automatically rebuild and deploy.

## Monitoring

- View logs in Render Dashboard → Your Service → Logs
- Check metrics in the Metrics tab
- Set up alerts for downtime in Settings

## Custom Domain

1. Go to Settings → Custom Domain
2. Add your domain
3. Update DNS records as instructed
4. Update `FRONTEND_ORIGINS` environment variable
