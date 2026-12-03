# Deployment Guide — Firebase, Docker, Artifact Registry & Google Cloud Run

> **Status Note:** This document describes the verified local configuration and target Cloud Run deployment procedure. Live cloud deployment and billing activation have **not** been executed and await explicit approval. For zero-billing split hosting on **Cloudflare Pages Free + Render Free**, see [`docs/FREE_HOSTING_DEPLOYMENT.md`](FREE_HOSTING_DEPLOYMENT.md).

---

## 1. Architecture Summary (Single Same-Origin Cloud Run Service)

CareerPilot AI is packaged to run as **one unified Cloud Run service (`careerpilot-ai`)** in **`asia-south1`** (`careerpilot-ai-71aaf`):
- **Frontend SPA + Backend API on one origin**: Express (`server/dist/index.js`) listens on `0.0.0.0:$PORT` (`8080`), handles `/api/*` and `/api/health*` endpoints, and serves the static Vite production bundle (`client/dist`) with SPA fallback routing.
- **Benefits of single-service deployment**: Zero cross-origin CORS friction for same-origin web traffic, single scaling/billing unit, single TLS endpoint for Firebase Authorized Domains, and zero secret exposure in static builds.

---

## 2. Prerequisites & macOS CLI Setup

Before running any remote deployment commands, install and authenticate the required tools on macOS:

```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install Google Cloud CLI, Firebase CLI, and Docker Desktop
brew install --cask google-cloud-sdk docker
npm install -g firebase-tools

# Authenticate interactively via browser (do not paste tokens/passwords in chat)
gcloud auth login
gcloud config set project careerpilot-ai-71aaf
gcloud config set run/region asia-south1
firebase login
firebase use careerpilot-ai-71aaf
```

---

## 3. Environment Variable Inventory

| Variable | Purpose | Req / Opt | Scope | Secret | Production Configuration Location |
|---|---|---|---|---|---|
| `PORT` | HTTP listener port | Optional (Cloud Run sets `8080`) | Backend | Non-secret | Injected automatically by Cloud Run |
| `NODE_ENV` | Enables production security & log redaction | **Required** (`production`) | Backend | Non-secret | `Dockerfile` runner `ENV` / Cloud Run env vars |
| `CLIENT_ORIGIN` | Comma-separated CORS origins (empty restricts to same-origin) | Optional (`https://<cloud-run-url>`) | Backend | Non-secret | Cloud Run env vars |
| `GEMINI_API_KEY` | Google Gemini API key (`@google/genai`) | **Required** | Backend | **Secret** | Google Secret Manager (`gemini-api-key`) |
| `GEMINI_MODEL` | Active Gemini model ID | **Required** (`gemini-3.5-flash-lite`) | Backend | Non-secret | Cloud Run env vars |
| `GEMINI_THINKING_BUDGET` | Thinking budget (`0`, skipped automatically for `flash-lite`) | Optional (`0`) | Backend | Non-secret | Cloud Run env vars |
| `AI_TIMEOUT_MS` | Per-agent Gemini request timeout in ms | Optional (`90000`) | Backend | Non-secret | Cloud Run env vars |
| `API_TIMEOUT_MS` | Standard CRUD API timeout in ms | Optional (`15000`) | Backend | Non-secret | Cloud Run env vars |
| `FIREBASE_PROJECT_ID` | Expected Firebase project (`careerpilot-ai-71aaf`) | **Required** | Backend | Non-secret | Cloud Run env vars |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Single-line SA JSON (needed only if not relying on Cloud Run ADC) | Optional (ADC used on Cloud Run via `K_SERVICE`) | Backend | **Secret** | Google Secret Manager (`firebase-sa-json`) if used |
| `GOOGLE_APPLICATION_CREDENTIALS` | Local path to SA JSON outside Git repo | Local dev only | Backend | **Secret** | Local `.env` only (never Cloud Run) |
| `ALLOW_LOCAL_DEV_MODE` | Offline memory fallback flag (`false` in prod, forced off) | Forbidden in prod (`false`) | Backend | Non-secret | Omitted in prod (hard-disabled when `NODE_ENV=production`) |
| `FIRESTORE_EMULATOR_HOST` / `FIREBASE_AUTH_EMULATOR_HOST` | Local emulator hosts | Local dev only | Backend | Non-secret | Omitted in prod |
| `VITE_FIREBASE_API_KEY` | Public Firebase Web API key | **Required** | Frontend | Public | Docker `--build-arg` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `careerpilot-ai-71aaf.firebaseapp.com` | **Required** | Frontend | Public | Docker `--build-arg` |
| `VITE_FIREBASE_PROJECT_ID` | `careerpilot-ai-71aaf` | **Required** | Frontend | Public | Docker `--build-arg` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `careerpilot-ai-71aaf.firebasestorage.app` | **Required** | Frontend | Public | Docker `--build-arg` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase sender ID | **Required** | Frontend | Public | Docker `--build-arg` |
| `VITE_FIREBASE_APP_ID` | Firebase web app ID | **Required** | Frontend | Public | Docker `--build-arg` |
| `VITE_FIREBASE_MEASUREMENT_ID` | Google Analytics measurement ID | Optional | Frontend | Public | Docker `--build-arg` |
| `VITE_API_BASE_URL` | Leave empty for same-origin `/api/*` routing | Optional (`""`) | Frontend | Public | Docker `--build-arg` (default `""`) |

---

## 4. Firebase Production Preparation (`careerpilot-ai-71aaf`)

1. **Authentication Providers**:
   - Ensure **Email/Password** and **Google** providers are enabled under **Firebase Console → Authentication → Sign-in method**.
   - **Authorized Domains Checklist** (immediately after obtaining the Cloud Run URL):
     - Open **Firebase Console → Authentication → Settings → Authorized domains**.
     - Keep `localhost` for local testing.
     - Click **Add domain** and enter your `*.run.app` hostname (and any custom domain) so Email/Password links and Google OAuth popups succeed.
2. **Firestore Security Rules & Composite Indexes**:
   Deploy rules and indexes directly from repository root (verify `firebase.json` points to `firestore.rules` and `firestore.indexes.json`):
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```

---

## 5. Google Cloud Infrastructure & Secret Manager Setup (`asia-south1`)

### A. Required APIs
Enabling these APIs and deploying Cloud Run requires an active GCP billing account linked to the deployment project:

```bash
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  firestore.googleapis.com
```

### B. Dedicated Least-Privilege Runtime Service Account
Because `server/src/config/firebase.ts` automatically uses Application Default Credentials (`applicationDefault()`) whenever `K_SERVICE` is set by Cloud Run, you do **not** have to export long-lived JSON keys if the Cloud Run runtime service account is granted Firestore access:

```bash
PROJECT_ID="careerpilot-ai-71aaf"
RUNTIME_SA="careerpilot-runner@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud iam service-accounts create careerpilot-runner \
  --display-name="CareerPilot Cloud Run Runtime"

# Grant Firestore read/write via ADC
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${RUNTIME_SA}" \
  --role="roles/datastore.user"
```

### C. Secret Manager (`gemini-api-key`, optional `firebase-sa-json`)
Never pass `GEMINI_API_KEY` as a plain Cloud Run environment variable or inside Docker layers:

```bash
printf "%s" "<YOUR_GEMINI_API_KEY>" | gcloud secrets create gemini-api-key --data-file=-

gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${RUNTIME_SA}" \
  --role="roles/secretmanager.secretAccessor"
```

*(Optional fallback: only if using an external service-account JSON instead of Cloud Run ADC, create `firebase-sa-json` from `/Users/<you>/.secrets/careerpilot-sa.json` and grant `roles/secretmanager.secretAccessor` on that secret too.)*

### D. Artifact Registry Repository (`careerpilot`)
```bash
gcloud artifacts repositories create careerpilot \
  --repository-format=docker \
  --location=asia-south1 \
  --description="CareerPilot AI container images"

gcloud auth configure-docker asia-south1-docker.pkg.dev
```

---

## 6. Docker Build & Local Validation

Verify TypeScript, production bundle, unit tests, and bundle secret checks first:

```bash
npm run typecheck
npm run build
npm test
npm run verify:prod
```

Build the multi-stage non-root image locally (no secrets baked in):

```bash
IMAGE="asia-south1-docker.pkg.dev/careerpilot-ai-71aaf/careerpilot/careerpilot-ai:latest"

docker build \
  --build-arg VITE_FIREBASE_API_KEY="<PUBLIC_FIREBASE_WEB_API_KEY>" \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN="careerpilot-ai-71aaf.firebaseapp.com" \
  --build-arg VITE_FIREBASE_PROJECT_ID="careerpilot-ai-71aaf" \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET="careerpilot-ai-71aaf.firebasestorage.app" \
  --build-arg VITE_FIREBASE_MESSAGING_SENDER_ID="<SENDER_ID>" \
  --build-arg VITE_FIREBASE_APP_ID="<APP_ID>" \
  --build-arg VITE_FIREBASE_MEASUREMENT_ID="<MEASUREMENT_ID>" \
  -t "$IMAGE" .
```

Optional local container verification (before pushing):
```bash
docker run --rm -p 8080:8080 \
  -e PORT=8080 \
  -e NODE_ENV=production \
  -e GEMINI_MODEL="gemini-3.5-flash-lite" \
  -e GEMINI_API_KEY="<YOUR_GEMINI_API_KEY>" \
  -e FIREBASE_PROJECT_ID="careerpilot-ai-71aaf" \
  -e FIREBASE_SERVICE_ACCOUNT_JSON="$(cat ~/.secrets/careerpilot-sa.json | tr -d '\n')" \
  "$IMAGE"
```

---

## 7. Cloud Run Deployment Configuration (`careerpilot-ai` / `asia-south1`)

Recommended low-cost starter profile:
- **Region**: `asia-south1` (colocated with Firestore `asia-south1`)
- **Min instances**: `0` (scales to zero when idle; zero idle compute billing)
- **Max instances**: `5` (caps runaway burst cost)
- **CPU / Memory**: `1 vCPU`, `512Mi` RAM
- **Concurrency**: `80` concurrent requests per container
- **Request timeout**: `120s` (exceeds `AI_TIMEOUT_MS=90000` + `5s` Express guard)
- **Health checks**: Container `HEALTHCHECK` and Cloud Run HTTP startup/liveness probes target `/api/health` and `/api/health/ready`

```bash
PROJECT_ID="careerpilot-ai-71aaf"
REGION="asia-south1"
IMAGE="asia-south1-docker.pkg.dev/${PROJECT_ID}/careerpilot/careerpilot-ai:latest"
RUNTIME_SA="careerpilot-runner@${PROJECT_ID}.iam.gserviceaccount.com"

docker push "$IMAGE"

gcloud run deploy careerpilot-ai \
  --image "$IMAGE" \
  --region "$REGION" \
  --platform managed \
  --service-account "$RUNTIME_SA" \
  --allow-unauthenticated \
  --port 8080 \
  --cpu 1 \
  --memory 512Mi \
  --concurrency 80 \
  --timeout 120 \
  --min-instances 0 \
  --max-instances 5 \
  --set-env-vars "NODE_ENV=production,FIREBASE_PROJECT_ID=${PROJECT_ID},GEMINI_MODEL=gemini-3.5-flash-lite,GEMINI_THINKING_BUDGET=0,AI_TIMEOUT_MS=90000,API_TIMEOUT_MS=15000" \
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest"
```

After deployment prints the Cloud Run service URL (`https://careerpilot-ai-...run.app`), update `CLIENT_ORIGIN` on the service and register the domain in Firebase Authorized Domains:

```bash
SERVICE_URL="$(gcloud run services describe careerpilot-ai --region asia-south1 --format='value(status.url)')"
gcloud run services update careerpilot-ai \
  --region asia-south1 \
  --update-env-vars "CLIENT_ORIGIN=${SERVICE_URL}"
```

---

## 8. Cost & Billing Breakdown (Always-Free vs Usage-Based)

> **Important Gemini Free-Tier Warning:** Google AI Studio enforces Gemini API Free Tier eligibility per Google Cloud project **only when no active billing account is linked**. Once you link a billing account to `careerpilot-ai-71aaf` to use Cloud Run / Secret Manager / Artifact Registry, any Gemini API key belonging to `careerpilot-ai-71aaf` converts to **Pay-As-You-Go** token billing. To keep Gemini AI on the Free Tier, generate/keep the backend `GEMINI_API_KEY` under a separate unbilled AI Studio project (without linking billing there), or monitor paid token usage under budget alerts.

| Service | Free Tier / Allowance | Usage-Based / Recurring Cost Risk | Optimization Control |
|---|---|---|---|
| **Cloud Run** | 2M requests/mo, 180k vCPU-sec, 360k GiB-sec active time globally/month | Cold-start or traffic spikes beyond monthly allowance; zero cost at `0` idle instances | `--min-instances 0`, `--max-instances 5`, `--memory 512Mi` |
| **Artifact Registry** | `0.5 GiB`-month container storage free per billing account | Storage over `0.5 GiB` (~`$0.10/GiB-mo`); intra-region `asia-south1` pulls are free | Keep image slim (`--omit=dev`) and prune old tags regularly |
| **Cloud Build** | `120` build-minutes/day free (`e2-standard-2`) | Paid only above `120` minutes/day (or larger machine types) | Build locally (`docker build`) or infrequent CI runs |
| **Secret Manager** | No permanent broad Always-Free tier beyond trial credits | ~`$0.06`/active secret version/mo + ~`$0.03` per `10k` accesses (in Cloud Run env bindings, accessed on container startup only) | Use Cloud Run ADC for Firestore (avoid extra secret) and destroy rotated old versions |
| **Firestore** (`asia-south1`) | 1 GiB storage, 50k reads/day, 20k writes/day, 20k deletes/day, 10 GiB/mo egress | Overages billed per read/write/GiB; PITR backups require billing | Bounded `store.ts` `.limit()` queries + UI caching |
| **Gemini API (`gemini-3.5-flash-lite`)** | Free on an **unbilled** GCP project (subject to AI Studio RPM/RPD caps) | If project is billed: Flash-Lite is usage-metered per million input/output tokens | Rate limit (`25/min` on `/api/ai`), single retry cap (`maxAttempts=2`), skip `thinkingConfig` |
| **Cloud Logging & Egress** | Monthly logging ingestion free tier; standard GCP internet egress rates apply | Verbose logs or large asset downloads outside allowance | Compact non-PII API request logs (`method path status ms`) + gzip/split SPA chunks |

*Always verify exact regional rates against live Google Cloud Pricing Calculator and Google AI Studio rate-limit dashboards before enabling billing.*

---

## 9. Health Verification & Instant Rollback

### Verification
```bash
curl -fsS "${SERVICE_URL}/api/health"
curl -fsS "${SERVICE_URL}/api/health/ready"
```
Confirm `status: "ok"`, `ready: true`, `checks.gemini: "configured"`, and `checks.firebase: "configured"`.

### Instant Rollback
```bash
gcloud run revisions list --service careerpilot-ai --region asia-south1
gcloud run services update-traffic careerpilot-ai \
  --region asia-south1 \
  --to-revisions <PREVIOUS_HEALTHY_REVISION>=100
```
