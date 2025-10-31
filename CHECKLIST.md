# Quick Start Checklist

## 🚀 Local Development Setup

- [ ] Install Node.js (v18+)
- [ ] Clone the repository
- [ ] Install dependencies: `npm install`
- [ ] Install server dependencies: `cd server && npm install && cd ..`
- [ ] Set up PostgreSQL database
- [ ] Copy environment file: `cp server/.env.example server/.env`
- [ ] Update `server/.env` with your database credentials
- [ ] Run development servers: `npm run dev`
- [ ] Open browser: http://localhost:5173
- [ ] Test API: http://localhost:8080/api/auth/me

## ✅ Pre-Deployment Checklist

- [ ] All changes committed to Git
- [ ] Database schema is up to date
- [ ] Environment variables documented
- [ ] Local build test: `npm run build`
- [ ] Local production test: `npm start`
- [ ] All features tested in production mode
- [ ] No hardcoded secrets in code
- [ ] `.env` files are in `.gitignore`
- [ ] Push to GitHub repository

## 🌐 Render Deployment Checklist

### Database Setup
- [ ] Create PostgreSQL database on Render
- [ ] Copy "External Database URL"
- [ ] Note SSL is required (`DB_SSL=true`)

### Web Service Setup
- [ ] Create new Web Service on Render
- [ ] Connect GitHub repository
- [ ] Select correct branch (e.g., `main` or `feature/auth`)
- [ ] Verify build command: `npm install && npm run build`
- [ ] Verify start command: `npm start`

### Environment Variables
- [ ] `NODE_ENV` = `production`
- [ ] `DATABASE_URL` = (from PostgreSQL database)
- [ ] `AUTH_SECRET` = (generate 32+ random characters)
- [ ] `DB_SSL` = `true`
- [ ] `FRONTEND_ORIGINS` = (your Render URL)
- [ ] `PORT` = (leave empty, Render sets automatically)

### Post-Deployment
- [ ] Check deployment logs for errors
- [ ] Visit your Render URL
- [ ] Test login functionality
- [ ] Test API endpoints
- [ ] Test manager dashboard
- [ ] Test cashier interface
- [ ] Monitor logs for issues

## 🔧 Testing Checklist

### Development Mode (`npm run dev`)
- [ ] Frontend loads at :5173
- [ ] Backend responds at :8080
- [ ] API proxy works (/api/*)
- [ ] Hot reload works
- [ ] Database connection works
- [ ] Authentication works

### Production Mode (`npm start`)
- [ ] Build completes without errors
- [ ] Server starts on port 8080
- [ ] Frontend loads at :8080
- [ ] All routes work (refresh test)
- [ ] API calls work
- [ ] Static assets load correctly

### Production Deployment (Render)
- [ ] Build succeeds on Render
- [ ] Service is running
- [ ] Health check passes
- [ ] Frontend loads
- [ ] API responds
- [ ] Database connects
- [ ] Authentication works
- [ ] No CORS errors
- [ ] Client-side routing works

## 🐛 Troubleshooting Checklist

### Build Fails
- [ ] Check Node.js version (18+)
- [ ] Delete `node_modules` and reinstall
- [ ] Delete `server/node_modules` and reinstall
- [ ] Check for TypeScript errors
- [ ] Review build logs

### Server Won't Start
- [ ] Check `DATABASE_URL` is set
- [ ] Verify database is accessible
- [ ] Check `AUTH_SECRET` is set
- [ ] Review server logs
- [ ] Verify port is not in use

### Frontend Issues
- [ ] Clear browser cache
- [ ] Check browser console for errors
- [ ] Verify API proxy in `vite.config.ts`
- [ ] Check network tab for failed requests

### Database Issues
- [ ] Verify connection string format
- [ ] Check `DB_SSL` setting matches database
- [ ] Test database connection separately
- [ ] Review database logs
- [ ] Verify database schema exists

### Render Issues
- [ ] Check all environment variables are set
- [ ] Verify build and start commands
- [ ] Review deployment logs
- [ ] Check service status
- [ ] Verify branch is correct
- [ ] Test database connection from Render

## 📚 Documentation Reference

- **Full documentation**: `README.md`
- **Deployment guide**: `DEPLOYMENT.md`
- **Configuration details**: `RECONFIGURATION.md`
- **Environment template**: `.env.example`
- **Server env template**: `server/.env.example`

## 🎯 Quick Commands

```bash
# Development
npm run dev              # Run both frontend and backend
npm run dev:client       # Frontend only
npm run dev:server       # Backend only

# Building
npm run build            # Build both
npm run build:client     # Frontend only
npm run build:server     # Backend only

# Production
npm start                # Run production server

# Cleaning
rm -rf node_modules server/node_modules dist server/dist
npm install && cd server && npm install
```

## 💡 Tips

1. **Always test locally first**: Run `npm run build && npm start` before deploying
2. **Check logs often**: Logs are your best friend for debugging
3. **Use environment variables**: Never hardcode secrets
4. **Test in production mode**: Development can hide issues
5. **Monitor after deployment**: Watch for errors in the first hour

## ✨ Success Criteria

Your deployment is successful when:
- ✅ Build completes without errors
- ✅ Server starts and stays running
- ✅ Frontend loads at your Render URL
- ✅ Users can log in
- ✅ API requests work
- ✅ Database operations succeed
- ✅ No errors in logs
- ✅ Client-side routing works (refresh test)

---

**Need help?** Check `DEPLOYMENT.md` for detailed troubleshooting steps.
