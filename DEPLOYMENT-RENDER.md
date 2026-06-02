# Deploy Express API on Render (Option A)

The Vercel React app needs the **Node/Express** API in `server/`, not the Streamlit URL.

## 1. Push to GitHub

Ensure `server/`, `render.yaml`, and this file are on your default branch.

## 2. Create the Render service

**Blueprint (fastest)**

1. [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint**
2. Connect the repo and apply `render.yaml`
3. When prompted, set:
   - `GEMINI_API_KEY` — your Gemini key
   - `CLIENT_URL` — your Vercel URL, e.g. `https://your-app.vercel.app`

**Manual**

1. **New +** → **Web Service** → connect repo
2. Settings:

   | Field | Value |
   |-------|--------|
   | Root Directory | `server` |
   | Build Command | `npm run render:build` |
   | Start Command | `npm start` |
   | Health Check Path | `/api/v1/health` |

3. Environment variables:

   | Key | Value |
   |-----|--------|
   | `GEMINI_API_KEY` | Your Gemini API key |
   | `CLIENT_URL` | Your Vercel app URL (no trailing slash) |
   | `NODE_ENV` | `production` |

## 3. Verify Render

Open:

```text
https://<your-service>.onrender.com/api/v1/health
```

Expect JSON with `"status": "ok"` and `"geminiConfigured": true`.

Root URL `/` returns service info JSON.

## 4. Configure Vercel

1. Project → **Settings** → **Environment Variables**
2. `VITE_API_BASE` = `https://<your-service>.onrender.com` (no trailing slash)
3. **Redeploy** the Vercel project (required after env changes)

## 5. Stack overview

| Host | URL | Role |
|------|-----|------|
| Render | `https://….onrender.com` | REST API for React app |
| Vercel | `https://….vercel.app` | React UI |
| Streamlit | `https://….streamlit.app` | Optional standalone evaluator (unchanged) |

## Troubleshooting

| Issue | Fix |
|-------|-----|
| Build fails: `tsc: not found` | Use build command `npm run render:build` |
| Health check fails | Root Directory must be `server` |
| `geminiConfigured: false` | Set `GEMINI_API_KEY` on Render and redeploy |
| Vercel still errors | Redeploy Vercel after setting `VITE_API_BASE` |
| Cold start timeout (free tier) | Wait 30–60s and retry |
