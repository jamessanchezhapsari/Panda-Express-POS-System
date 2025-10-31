# Deploying to Render

This guide will help you deploy both the frontend and backend to Render as a single web service.

## Prerequisites

1. A [Render account](https://render.com) (free tier works fine)
2. Your code pushed to GitHub
3. A PostgreSQL database (you can create one on Render too)

## Deployment Steps

### Option 1: Using Render Blueprint (Recommended)

1. **Push your code to GitHub**
   ```bash
   git add .
   git commit -m "Add Render deployment config"
   git push
   ```

2. **Go to Render Dashboard**
   - Navigate to [render.com/dashboard](https://render.com/dashboard)
   - Click "New +" → "Blueprint"

3. **Connect your GitHub repository**
   - Select your repository
   - Render will detect the `render.yaml` file

4. **Set up environment variables**
   - `DATABASE_URL`: Your PostgreSQL connection string
   - `JWT_SECRET`: Will be auto-generated
   - `FRONTEND_ORIGINS`: Will be set to your Render URL
   - Add any other environment variables from your `.env` file

5. **Deploy!**
   - Click "Apply"
   - Wait for the build to complete (5-10 minutes first time)

### Option 2: Manual Setup

1. **Create PostgreSQL Database** (if you don't have one)
   - Go to Render Dashboard
   - New + → PostgreSQL
   - Free tier is fine for testing
   - Copy the "Internal Database URL"

2. **Create Web Service**
   - Go to Render Dashboard
   - New + → Web Service
   - Connect your GitHub repository
   - Configure:
     - **Name**: pos-system (or your choice)
     - **Region**: Choose closest to your users
     - **Branch**: main (or your default branch)
     - **Root Directory**: Leave blank
     - **Environment**: Node
     - **Build Command**: `npm run build:all`
     - **Start Command**: `cd server && npm start`
     - **Plan**: Free

3. **Add Environment Variables**
   Go to Environment tab and add:
   ```
   NODE_ENV=production
   PORT=10000
   DATABASE_URL=<your-postgres-url>
   JWT_SECRET=<generate-a-random-string>
   FRONTEND_ORIGINS=https://your-app-name.onrender.com
   ```

4. **Deploy**
   - Click "Create Web Service"
   - Render will automatically build and deploy

## Important Notes

### Free Tier Limitations
- Service spins down after 15 minutes of inactivity
- First request after spin-down takes 30-50 seconds
- 750 hours/month free (enough for one service)

### Environment Variables to Set
Make sure to add all environment variables from your `.env` file:
- `DATABASE_URL`
- `JWT_SECRET`
- `FRONTEND_ORIGINS` (should be your Render URL)
- Any other custom variables

### Updating CORS Origins
After deployment, update your `FRONTEND_ORIGINS` environment variable to include your actual Render URL:
```
https://pos-system.onrender.com
```

## Post-Deployment

1. **Test your deployment**
   - Visit your Render URL
   - Check that the frontend loads
   - Test API endpoints at `/api/*`

2. **Monitor logs**
   - Go to Render Dashboard → Your Service → Logs
   - Watch for any errors

3. **Set up custom domain** (optional)
   - Go to Settings → Custom Domain
   - Follow instructions to add your domain

## Troubleshooting

### Build fails
- Check the build logs in Render dashboard
- Make sure all dependencies are in `package.json`
- Verify TypeScript compiles locally: `npm run build:all`

### App doesn't load
- Check environment variables are set correctly
- Verify `NODE_ENV=production`
- Check logs for errors

### Database connection fails
- Verify `DATABASE_URL` is correct
- Check that database is in the same region (for better performance)
- Make sure database is running

### 404 on routes
- Ensure the catch-all route is working in `server/index.ts`
- Check that `dist` folder is being created during build

## Alternative: Separate Frontend and Backend

If you prefer to deploy them separately:

### Frontend on Render Static Site
1. New + → Static Site
2. Build Command: `npm run build`
3. Publish Directory: `dist`

### Backend on Render Web Service
1. New + → Web Service
2. Root Directory: `server`
3. Build Command: `npm install && npm run build`
4. Start Command: `npm start`

Then update CORS settings to allow the frontend URL.
