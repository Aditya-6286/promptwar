# Deployment Guide — Firebase, Docker & Google Cloud Run

## 1. Prerequisites

Ensure the following tools and accounts are configured before deploying:
- Google Cloud CLI (`gcloud`) authenticated (`gcloud auth login`) with a billing-enabled GCP project
- Docker CLI (or Google Cloud Build)
- Firebase CLI (`npm install -g firebase-tools`) for deploying Firestore rules and indexes
- A Google Gemini API key (`GEMINI_API_KEY`)

---

## 2. Firebase Configuration & Security Rules

1. In the Firebase Console, create/select your project and enable:
   - **Authentication → Sign-in method → Email/Password**
   - **Cloud Firestore** (Production mode)
2. Deploy Firestore security rules and composite indexes:
   ```bash
   firebase login
   firebase use <YOUR_FIREBASE_PROJECT_ID>
   firebase deploy --only firestore:rules,firestore:indexes
   ```
3. Obtain Firebase Web SDK config values (`VITE_FIREBASE_*`) for the frontend build, and generate a Firebase Service Account JSON key for backend verification (or grant Cloud Run's runtime service account `Cloud Datastore User` / `Firebase Admin` IAM roles).

---

## 3. Store Production Secrets in Secret Manager

Never bake `GEMINI_API_KEY` or `FIREBASE_SERVICE_ACCOUNT_JSON` into Docker images or commit them to Git.

```bash
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com

printf "%s" "<YOUR_GEMINI_API_KEY>" | gcloud secrets create gemini-api-key --data-file=-
gcloud secrets create firebase-sa-json --data-file=/path/to/service-account.json
```

---

## 4. Build & Test Docker Image Locally

```bash
docker build \
  --build-arg VITE_FIREBASE_API_KEY="<YOUR_WEB_API_KEY>" \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN="<YOUR_PROJECT>.firebaseapp.com" \
  --build-arg VITE_FIREBASE_PROJECT_ID="<YOUR_PROJECT_ID>" \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET="<YOUR_PROJECT>.firebasestorage.app" \
  --build-arg VITE_FIREBASE_MESSAGING_SENDER_ID="<YOUR_SENDER_ID>" \
  --build-arg VITE_FIREBASE_APP_ID="<YOUR_APP_ID>" \
  -t careerpilot-ai:local .

docker run --rm -p 8080:8080 \
  -e PORT=8080 \
  -e NODE_ENV=production \
  -e GEMINI_API_KEY="<YOUR_GEMINI_API_KEY>" \
  -e FIREBASE_PROJECT_ID="<YOUR_PROJECT_ID>" \
  -e FIREBASE_SERVICE_ACCOUNT_JSON="$(cat /path/to/service-account.json | tr -d '\n')" \
  careerpilot-ai:local
```

---

## 5. Deploy to Google Cloud Run

```bash
PROJECT_ID="<YOUR_GCP_PROJECT_ID>"
REGION="us-central1"
IMAGE="gcr.io/${PROJECT_ID}/careerpilot-ai:latest"

docker tag careerpilot-ai:local "$IMAGE"
docker push "$IMAGE"

gcloud run deploy careerpilot-ai \
  --image "$IMAGE" \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --min-instances 0 \
  --max-instances 5 \
  --memory 512Mi \
  --set-env-vars "NODE_ENV=production,FIREBASE_PROJECT_ID=${PROJECT_ID},GEMINI_MODEL=gemini-2.5-flash,CLIENT_ORIGIN=https://<YOUR_CLOUD_RUN_DOMAIN>" \
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest,FIREBASE_SERVICE_ACCOUNT_JSON=firebase-sa-json:latest"
```

> **Note on access model**: `--allow-unauthenticated` makes the public Landing Page and Login/Sign-Up SPA accessible in browsers, while every private `/api/*` endpoint and Firestore collection remains strictly protected by Firebase ID token verification and `firestore.rules`.

---

## 6. Post-Deployment Verification

1. Check liveness and readiness:
   - `curl https://<YOUR_CLOUD_RUN_URL>/api/health` → `200 OK`
   - `curl https://<YOUR_CLOUD_RUN_URL>/api/health/ready` → `200 OK` with `"gemini": "configured"`, `"firebase": "configured"`
2. Add your Cloud Run domain to **Firebase Console → Authentication → Settings → Authorized domains**.
3. Verify the full student workflow in a browser (sign up, onboarding, career discovery, skill gap, roadmap, project lab, opportunity tracking, AI career coach, and refresh persistence).
