# CareerPilot AI — ₹0 Free Hosting Guide (Cloudflare Pages + Render Free)

> **Architecture:** Split static frontend (**Cloudflare Pages Free**) + managed Express Node.js backend (**Render Free**) + existing **Firebase (`careerpilot-ai-71aaf`) Spark Plan** + **Gemini API Free Tier (`gemini-3.5-flash-lite`)**. Zero Google Cloud billing or credit card infrastructure required.

---

## 1. Compatibility Summary

| Layer | Service | Plan | Why It Fits |
|---|---|---|---|
| **Frontend SPA** | Cloudflare Pages | Free | Serves Vite static bundle (`client/dist`), honors `client/public/_redirects` for all 15 React Router routes, and sets `Cross-Origin-Opener-Policy: same-origin-allow-popups` in `client/public/_headers` for Google Auth popups. |
| **Backend API** | Render Web Service | Free | Runs compiled Express 5 server (`server/dist/index.js`) with `@careerpilot/shared`, binds `0.0.0.0:$PORT`, exposes lightweight `GET /api/health`, and enforces strict CORS against your exact `*.pages.dev` origin. |
| **Auth & DB** | Firebase Auth + Firestore | Spark (Free) | Frontend authenticates with Firebase Web SDK (`careerpilot-ai-71aaf`); API requests carry short-lived `Authorization: Bearer <idToken>` headers (zero cross-site cookie dependency). |
| **AI Agents** | Google Gemini API | Free Tier | Backend calls `gemini-3.5-flash-lite` exclusively using server-side `GEMINI_API_KEY`; never exposed in Cloudflare Pages env vars or `client/dist`. |

---

## 2. Backend Setup: Render Free Web Service

1. **Create Web Service**:
   - **Root Directory**: `.` (repository root — required for npm workspaces `@careerpilot/shared` and `@careerpilot/server`)
   - **Runtime**: Node (`22` via `.node-version` or `NODE_VERSION=22`)
   - **Instance Type**: Free (`$0/month`)
   - **Build Command**:
     ```bash
     npm ci --include=dev && npm run build:server
     ```
     *(Why `--include=dev`? Render sets `NODE_ENV=production` during build if `NODE_ENV=production` is configured, which would skip TypeScript `tsc` unless devDependencies are installed for the build step. Why `build:server`? It builds `@careerpilot/shared` + `@careerpilot/server` cleanly without wasting Render Free memory building the frontend.)*
   - **Start Command**:
     ```bash
     npm run start
     ```
     *(Executes `node dist/index.js` inside `@careerpilot/server`, binding `0.0.0.0` on Render's injected `PORT`.)*
   - **Health Check Path**: `/api/health`
   - *Optional IaC*: A complete [`render.yaml`](../render.yaml) Blueprint is included at repository root (`region: singapore`, closest Render Free region to `asia-south1`).

2. **Render Environment Variables (Server-Side Only — Never Expose to Client)**:

   | Variable | Value / Notes | Secret |
   |---|---|---|
   | `NODE_ENV` | `production` | No |
   | `NODE_VERSION` | `22` | No |
   | `GEMINI_MODEL` | `gemini-3.5-flash-lite` | No |
   | `GEMINI_THINKING_BUDGET` | `0` | No |
   | `AI_TIMEOUT_MS` | `90000` | No |
   | `API_TIMEOUT_MS` | `15000` | No |
   | `FIREBASE_PROJECT_ID` | `careerpilot-ai-71aaf` | No |
   | `CLIENT_ORIGIN` | Exact Cloudflare Pages URL (e.g. `https://careerpilot-ai.pages.dev` — comma-separated if also allowing a custom domain) | No |
   | `GEMINI_API_KEY` | Your working Gemini API key from local `.env` | **Yes** |
   | **Firebase Admin Credentials** *(choose one)* | **Option A (Env Var):** `FIREBASE_SERVICE_ACCOUNT_JSON` set to the single-line contents of your local service-account JSON (`tr -d '\n' < ~/.secrets/careerpilot-sa.json \| pbcopy`)<br>**Option B (Render Secret File — Recommended):** Upload your service-account JSON under Render → *Secret Files* as `/etc/secrets/careerpilot-sa.json` and set `GOOGLE_APPLICATION_CREDENTIALS=/etc/secrets/careerpilot-sa.json` | **Yes** |

   > **Important on Render Runtime & Firebase Admin SDK:** Render containers do not run Google Cloud's metadata server, so `applicationDefault()` is unavailable. Setting either `FIREBASE_SERVICE_ACCOUNT_JSON` or a Render Secret File at `GOOGLE_APPLICATION_CREDENTIALS` initializes `firebase-admin` cleanly with project verification (`careerpilot-ai-71aaf`). Never set `ALLOW_LOCAL_DEV_MODE=true` (it is also ignored in production).

3. **Verify Backend Live**:
   - Visit `https://<your-render-service>.onrender.com/api/health/ready` → expect `200 OK` with `"gemini": "configured"`, `"firebase": "configured"`, `"ready": true`.

---

## 3. Frontend Setup: Cloudflare Pages Free

1. **Create Pages Project**:
   - **Root Directory**: `.` (repository root, so `package-lock.json` and `@careerpilot/shared` workspace resolve cleanly)
   - **Build Command**:
     ```bash
     npm run build:client
     ```
     *(Runs `npm run build --workspace=shared && npm run build --workspace=client` so `@careerpilot/shared/utils` is built before Vite bundles `client/`.)*
   - **Build Output Directory**: `client/dist`
   - **SPA Routing & Headers**: Automatically included in `client/dist/` from [`client/public/_redirects`](../client/public/_redirects) (`/* /index.html 200`) and [`client/public/_headers`](../client/public/_headers) (`Cross-Origin-Opener-Policy: same-origin-allow-popups`).

2. **Cloudflare Pages Environment Variables (Build-Time — Public Only)**:

   | Variable | Value |
   |---|---|
   | `NODE_VERSION` | `22` |
   | `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com` *(exact Render URL, NO trailing slash)* |
   | `VITE_FIREBASE_API_KEY` | Public Web API key for `careerpilot-ai-71aaf` |
   | `VITE_FIREBASE_AUTH_DOMAIN` | `careerpilot-ai-71aaf.firebaseapp.com` |
   | `VITE_FIREBASE_PROJECT_ID` | `careerpilot-ai-71aaf` |
   | `VITE_FIREBASE_STORAGE_BUCKET` | `careerpilot-ai-71aaf.firebasestorage.app` |
   | `VITE_FIREBASE_MESSAGING_SENDER_ID` | `1002000407994` |
   | `VITE_FIREBASE_APP_ID` | `1:1002000407994:web:2ba79bfa37032d29571183` |
   | `VITE_FIREBASE_MEASUREMENT_ID` | `G-YBVMNPPM4R` |
   | `VITE_USE_FIREBASE_EMULATORS` | `false` |

   > **Security Check:** Never add `GEMINI_API_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON`, or `GOOGLE_APPLICATION_CREDENTIALS` in Cloudflare Pages.

---

## 4. Final Cross-Service Wiring (`careerpilot-ai-71aaf` + CORS)

1. **Update Render `CLIENT_ORIGIN`**: Once Cloudflare Pages assigns `https://<your-project>.pages.dev`, set Render's `CLIENT_ORIGIN=https://<your-project>.pages.dev` (do **not** use `*`) and redeploy/restart Render. Note that trailing slashes are stripped safely on startup.
2. **Add Authorized Domain in Firebase Authentication**:
   - Open **Firebase Console → `careerpilot-ai-71aaf` → Authentication → Settings → Authorized domains → Add domain**.
   - Add `<your-project>.pages.dev` (and any custom domain) so Email/Password, Password Reset, and Google Sign-In popups authorize cleanly.
3. **Ensure Email/Password & Google Sign-In Providers Are Enabled**: Verify under **Firebase Console → Authentication → Sign-in method**.
4. **Deploy Firestore Rules & Indexes** *(when ready via Firebase CLI)*:
   ```bash
   firebase use careerpilot-ai-71aaf
   firebase deploy --only firestore:rules,firestore:indexes
   ```

---

## 5. Free-Tier Limitations & Operational Behavior

- **Render Free Web Service**:
  - Spins down after **15 minutes of inactivity**; the first request after idle incurs a **~30–60 second cold start** (subsequent dashboard/AI requests stay fast once warm).
  - Includes **750 free instance-hours/month** (1 single service running continuously stays within 750h/mo; multiple free web services share that 750h pool), `512 MiB` RAM, ephemeral filesystem (all persistent state lives safely in Cloud Firestore, nothing critical stored on Render local disk).
- **Cloudflare Pages Free**:
  - Unlimited static bandwidth & requests, up to `500` builds/month, `1` concurrent build.
  - Preview deployments generate unique subdomains (`<hash>.<project>.pages.dev`); remember only exact origins in `CLIENT_ORIGIN` and Firebase Authorized Domains can call the API/Auth.
- **Gemini API Free Tier (`gemini-3.5-flash-lite`)**:
  - Subject to per-minute/per-day AI Studio quotas on the key's GCP project (which has no billing enabled).
- **Firebase Spark Plan (`careerpilot-ai-71aaf`)**:
  - Firestore free daily quota: `50k` reads, `20k` writes, `20k` deletes/day, `1 GiB` storage.
