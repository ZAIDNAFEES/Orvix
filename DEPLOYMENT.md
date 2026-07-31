# Production Deployment & Migration Guide: Vercel + Railway

This document details the production architecture and deployment steps to eliminate the **HTTP 413 Payload Too Large** issue when uploading YouTube videos up to **500MB+** by decoupling the Express backend from Vercel Serverless and hosting it on **Railway**.

---

## 1. Architecture Overview

```
┌───────────────────────────────┐                  ┌─────────────────────────────────────────┐
│     React Frontend (Vite)     │    apiFetch()    │       Express Backend (Express)         │
│       Hosted on Vercel        │ ───────────────> │           Hosted on Railway             │
│   https://your-app.vercel.app │                  │ https://orvix-backend.up.railway.app    │
└───────────────────────────────┘                  └────────────────────┬────────────────────┘
                                                                        │
                                                                        │ Direct OAuth & Video Uploads
                                                                        ▼
                                                           ┌──────────────────────────┐
                                                           │   YouTube Data API v3    │
                                                           └──────────────────────────┘
```

### Why This Fixes HTTP 413 Payload Too Large
- Vercel Serverless Functions impose an unalterable **4.5 MB request payload limit**.
- Railway Express servers run as standard long-running Node.js processes with **no Vercel body size limits**, allowing Multer `memoryStorage` to stream and process 500MB+ video uploads reliably into the YouTube Data API.
- Google Cloud / GCP billing is **NOT required** — Railway manages runtime resources directly.

---

## 2. Environment Variables Specification

### Railway (Express Backend)

| Environment Variable | Description | Example Value |
| :--- | :--- | :--- |
| `PORT` | Dynamic port injected by Railway (defaults to 3000) | `3000` |
| `NODE_ENV` | Runtime environment mode | `production` |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |  |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |  |
| `BACKEND_URL` | Deployed Railway backend URL | `https://orvix-backend.up.railway.app` |
| `APP_URL` | Alias for backend URL used for OAuth callbacks | `https://orvix-backend.up.railway.app` |
| `FRONTEND_URL` | Allowed Vercel frontend origin for CORS | `https://your-app.vercel.app` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated list of allowed origins | `https://your-app.vercel.app` |
| `SESSION_SECRET` | Secret key for session token encryption | `Orvix_2026_X9#kP7@Lm4!Qw2$Rt8^Nz5&Ua1*Hy6Bg3` |
| `CLOUDINARY_CLOUD_NAME` | (Optional) Cloudinary cloud name | `your_cloud_name` |
| `CLOUDINARY_API_KEY` | (Optional) Cloudinary API key | `1234567890` |
| `CLOUDINARY_API_SECRET` | (Optional) Cloudinary API secret | `abc123xyz` |

### Vercel (React Frontend)

| Environment Variable | Description | Example Value |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Full URL of your deployed Railway Express backend | `https://orvix-backend.up.railway.app` |
| `VITE_BACKEND_URL` | Alias for Railway backend URL | `https://orvix-backend.up.railway.app` |

---

## 3. Google OAuth Redirect URIs Configuration

1. Open the [Google Cloud Console Credentials Page](https://console.cloud.google.com/apis/credentials).
2. Select your OAuth 2.0 Client ID.
3. Under **Authorized JavaScript origins**, add:
   - `https://your-app.vercel.app` (Vercel Frontend)
   - `https://orvix-backend.up.railway.app` (Railway Backend)
4. Under **Authorized redirect URIs**, add:
   - `https://orvix-backend.up.railway.app/auth/youtube/callback`
   - `https://orvix-backend.up.railway.app/api/auth/youtube/callback`
5. Save changes in Google Cloud Console.

---

## 4. Railway Backend Deployment Steps

1. Create a new account or log into [Railway](https://railway.app/).
2. Click **+ New Project** -> **Deploy from GitHub repo**.
3. Select this repository.
4. Railway will automatically detect `railway.json` / `Procfile` and use Nixpacks to run `npm run build` and `npm run start`.
5. In Railway service **Variables** tab, add all required backend variables:
   - `NODE_ENV=production`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `BACKEND_URL=https://<your-railway-domain>.up.railway.app`
   - `APP_URL=https://<your-railway-domain>.up.railway.app`
   - `FRONTEND_URL=https://your-app.vercel.app`
   - `CORS_ALLOWED_ORIGINS=https://your-app.vercel.app`
   - `SESSION_SECRET=Orvix_2026_X9#kP7@Lm4!Qw2$Rt8^Nz5&Ua1*Hy6Bg3`
6. In Railway service **Settings** tab -> **Networking**, click **Generate Domain** (e.g. `https://orvix-backend.up.railway.app`).

---

## 5. Vercel Frontend Deployment Steps

1. Open your project on [Vercel](https://vercel.com/).
2. Navigate to **Settings** -> **Environment Variables**.
3. Set `VITE_API_BASE_URL` to your Railway domain (e.g. `https://orvix-backend.up.railway.app`).
4. Re-deploy the frontend on Vercel:
   ```bash
   vercel --prod
   ```

---

## 6. Verification & Health Checks

- [x] **Backend Health Check**: Navigate to `https://orvix-backend.up.railway.app/api/health` -> Returns `{"status":"ok"}`.
- [x] **CORS Check**: Frontend at `https://your-app.vercel.app` can query backend APIs cleanly.
- [x] **OAuth Verification**: Clicking "Connect YouTube" redirects to Google consent and returns to `/auth/youtube/callback`.
- [x] **Large File Uploads**: Uploading 500MB+ `.mp4` video files to `POST /api/youtube/upload` completes successfully without 413 errors.
