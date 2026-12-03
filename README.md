# CareerPilot AI

**From Career Confusion to Career Confidence.**

CareerPilot AI is a production-hardened **Agentic Career Operating System** for college students across Engineering, Arts, Science, Commerce, Management, postgraduate programs, and fresh graduates. It combines a persistent Cloud Firestore student workspace with a central **Multi-Agent AI Orchestrator** powered by Google Gemini.

---

## Features

- **15 Complete Application Routes**:
  - Public: Landing Page (`/`), Sign Up (`/signup`), Login (`/login`), Password Reset (`/reset-password`)
  - Authenticated: Student Onboarding (`/onboarding`), Main Dashboard (`/dashboard`), Career Discovery (`/careers`), Skill Gap Analysis (`/skills`), Personalized Learning Roadmap (`/roadmap`), AI Project Lab (`/projects`), Opportunity Center (`/opportunities`), AI Career Coach (`/coach`), Professional Profile (`/profile`), Progress & Analytics (`/analytics`), Settings (`/settings`)
- **Authentication**: Firebase Email/Password, Google Sign-In (`GoogleAuthProvider`), Password Reset, and strictly non-production Local Dev Sandbox mode (`ALLOW_LOCAL_DEV_MODE=true`).
- **6 Specialised Gemini AI Agents + Central Orchestrator**:
  1. **Career Discovery Agent** — Analyzes academic degree, interests, skills, and ambitions across Technology, Business, and Other Fields.
  2. **Skill Gap Analysis Agent** — Compares self-reported competencies against target role benchmarks with clearly labeled `AI-Estimated` readiness scores.
  3. **Learning Roadmap Agent** — Builds both **30-day intensive sprints** and **90-day mastery plans** with daily tasks, verified public resource links, weekly milestones, and streak tracking.
  4. **Project Recommendation Agent** — Recommends Beginner, Intermediate, and Advanced portfolio projects with architecture overviews, milestone checklists, expected outcomes, portfolio tips, and GitHub checklists.
  5. **Opportunity Discovery Agent** — Evaluates eligibility against curated official portals and clearly labeled sample references with category, skill, location, and work-mode filters without fabricating active listings.
  6. **Personal Career Coach Agent** — Coordinates multi-agent insights with persistent memory, generates weekly summaries, helps with interview prep and resume feedback, and requires explicit student confirmation before modifying profile records.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Radix UI primitives, Lucide icons, Recharts, React Router v7, Firebase Web SDK
- **Backend**: Node.js 22, TypeScript, Express 5, Zod v4, Helmet, CORS allowlist, Express Rate Limit, Firebase Admin SDK
- **AI**: Google Gemini API (`@google/genai`) with structured JSON schemas, timeout cancellation, prompt-injection sanitization, and exponential backoff retries
- **Database**: Firebase Authentication + Cloud Firestore (12 collections)
- **Deployment**: Multi-stage Docker + Google Cloud Run

---

## Folder Structure

```text
CareerPilot AI/
├── shared/                  # Shared types, Zod schemas, curated career & opportunity catalogs
├── server/                  # Express REST API, Firebase Admin, Gemini client, 6 agents, orchestrator
├── client/                  # React + Vite + Tailwind SPA (route-split chunks)
├── docs/
│   ├── ARCHITECTURE.md      # System, agent, and Firestore schema documentation
│   ├── DEPLOYMENT.md        # Firebase, Emulator Suite, Docker & Cloud Run guide
│   └── SECURITY.md          # Auth, UID isolation, rules, API & AI guardrails
├── Dockerfile               # Multi-stage non-root Cloud Run image
├── firebase.json            # Firestore rules & indexes entrypoint
├── firestore.rules          # Strict uid-scoped security rules
├── firestore.indexes.json   # Composite query indexes
└── .env.example             # Environment variable template
```

---

## Local Setup & Development

### 1. Prerequisites
- **Node.js >= 22.0.0** and npm 10+
- Google Gemini API key (`GEMINI_API_KEY`)
- Firebase project with Email/Password Authentication and Cloud Firestore enabled

### 2. Install & Configure
```bash
npm install
cp .env.example .env
```
Populate `.env` with your Gemini and Firebase credentials.

> **Testing with Firebase Emulator Suite (recommended for local dev):** Set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8081`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, and `VITE_USE_FIREBASE_EMULATORS=true` in `.env`, then launch `firebase emulators:start --only auth,firestore`.
>
> **Offline dev fallback:** Setting `ALLOW_LOCAL_DEV_MODE=true` when `NODE_ENV=development` enables an in-memory store for UI testing without Firebase credentials. This flag is automatically disabled in production.

### 3. Run Development Servers
```bash
npm run dev
```
- Frontend Vite dev server: `http://localhost:5173`
- Backend Express API: `http://localhost:8080`

### 4. Typecheck, Build & Test
```bash
npm run typecheck
npm run build
npm test
npm run verify:prod
```

---

## Production Deployment Overview

CareerPilot AI deploys cleanly as a **single same-origin container** on **Google Cloud Run** (`careerpilot-ai` in `asia-south1`):
- The Express 5 server serves both `/api/*` endpoints and the built Vite static bundle (`client/dist`), listening on `0.0.0.0` and honoring the Cloud Run `PORT` (`8080`) environment variable.
- Backend secrets (`GEMINI_API_KEY`, plus optional `FIREBASE_SERVICE_ACCOUNT_JSON` when not relying solely on Cloud Run ADC) are injected at runtime via **Google Secret Manager**, while public `VITE_FIREBASE_*` values are passed at Docker build time.
- Container builds exclude `.env` and credential JSON files via `.dockerignore`, and run as non-root `node` inside a multi-stage `node:22-slim` image.
- **Full step-by-step guides**:
  - **₹0 Free Split Hosting (Cloudflare Pages + Render Free):** [`docs/FREE_HOSTING_DEPLOYMENT.md`](docs/FREE_HOSTING_DEPLOYMENT.md)
  - **Single-Container Google Cloud Run & Docker:** [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

---

## Environment Variables

Copy `.env.example` to `.env` for local development. Backend variables (`GEMINI_API_KEY`, `GEMINI_MODEL`, `FIREBASE_PROJECT_ID`, `GOOGLE_APPLICATION_CREDENTIALS` / `FIREBASE_SERVICE_ACCOUNT_JSON`, `CLIENT_ORIGIN`, `PORT`) stay strictly server-side; only `VITE_FIREBASE_*` and `VITE_API_BASE_URL` are embedded into the Vite frontend bundle. See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md#3-environment-variable-inventory) for the full production inventory table.

---

## Security & Troubleshooting

- **Secrets**: Never commit `.env` or service account JSON files. `GEMINI_API_KEY` stays server-side only.
- **`503 GEMINI_UNCONFIGURED` / `503 DATABASE_UNCONFIGURED`**: Check `/api/health/ready` and verify `.env` (or Cloud Run Secret Manager bindings).
- **CORS `403`**: Add your deployed frontend domain to `CLIENT_ORIGIN` (comma-separated).
- **Documentation**: See [ARCHITECTURE.md](docs/ARCHITECTURE.md), [DEPLOYMENT.md](docs/DEPLOYMENT.md), and [SECURITY.md](docs/SECURITY.md).
