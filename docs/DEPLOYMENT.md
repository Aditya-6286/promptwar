# Deployment Guide — Firebase & Google Cloud Run

## 1. Firebase Setup

1. Create a Firebase project in the Firebase Console.
2. Enable **Authentication → Sign-in method → Email/Password**.
3. Create a **Cloud Firestore** database in production mode.
4. Deploy Firestore security rules and composite indexes:
   ```bash
   firebase login
   firebase use <YOUR_FIREBASE_PROJECT_ID>
   firebase deploy --only firestore:rules,firestore:indexes
   ```
5. Generate a service account JSON key for backend verification (or attach the Firebase/Firestore IAM role to the Cloud Run service account).

---

## 2. Google Cloud Run Deployment

### Prerequisites
- Google Cloud CLI (`gcloud`) installed and authenticated (`gcloud auth login`)
- A Google Cloud project with billing enabled
- Required APIs enabled:
  ```bash
  gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com
  ```

### Store Secrets in Secret Manager
Never bake secrets into Docker images or commit `.env` files.
```bash
printf "%s" "<YOUR_GEMINI_API_KEY>" | gcloud secrets create gemini-api-key --data-file=-
gcloud secrets create firebase-sa-json --data-file=/path/to/service-account.json
```

### Build & Deploy Container
Pass public `VITE_FIREBASE_*` values as build args (or via Cloud Build substitutions) and bind secrets at runtime:

```bash
PROJECT_ID="<YOUR_GCP_PROJECT_ID>"
REGION="us-central1"
IMAGE="gcr.io/${PROJECT_ID}/careerpilot-ai:latest"

docker build \
  --build-arg VITE_FIREBASE_API_KEY="<YOUR_WEB_API_KEY>" \
  --build-arg VITE_FIREBASE_AUTH_DOMAIN="<YOUR_PROJECT>.firebaseapp.com" \
  --build-arg VITE_FIREBASE_PROJECT_ID="<YOUR_PROJECT_ID>" \
  --build-arg VITE_FIREBASE_STORAGE_BUCKET="<YOUR_PROJECT>.firebasestorage.app" \
  --build-arg VITE_FIREBASE_MESSAGING_SENDER_ID="<YOUR_SENDER_ID>" \
  --build-arg VITE_FIREBASE_APP_ID="<YOUR_APP_ID>" \
  -t "$IMAGE" .

docker push "$IMAGE"

gcloud run deploy careerpilot-ai \
  --image "$IMAGE" \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "NODE_ENV=production,FIREBASE_PROJECT_ID=<YOUR_PROJECT_ID>,GEMINI_MODEL=gemini-2.5-flash" \
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest,FIREBASE_SERVICE_ACCOUNT_JSON=firebase-sa-json:latest"
```

### Post-Deployment Verification
1. Visit `https://<YOUR_CLOUD_RUN_URL>/api/health` and verify `status: "ok"`, `checks.gemini: "configured"`, and `checks.firebase: "configured"`.
2. Add your Cloud Run domain to **Firebase Console → Authentication → Settings → Authorized domains**.
3. Sign up a test student account, complete onboarding, and verify Firestore persistence + AI agent responses.
