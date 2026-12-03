# CareerPilot AI

**From Career Confusion to Career Confidence — Your Personal Agentic Career Operating System.**

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.0.0-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Google Gemini](https://img.shields.io/badge/Gemini-gemini--3.5--flash--lite-8E75B2?logo=google-gemini&logoColor=white)](https://ai.google.dev/)

---

## 1. Overview & Problem Statement

College students across Engineering, Arts, Science, Commerce, Management, and Postgraduate programs struggle with fragmented career guidance—generic LLM chats lack persistent memory of their degree, verified skills, study hours, and completed projects, while static checklists cannot adapt as skills improve.

**CareerPilot AI** solves this by combining a persistent **Cloud Firestore** student workspace with a central **Multi-Agent AI Orchestrator** powered by Google Gemini (`gemini-3.5-flash-lite`). Instead of a one-off chatbot, six specialized Gemini agents coordinate through structured JSON schemas, strict Zod validation, and shared student context to move learners from exploration to measurable daily execution.

---

## 2. Key Features & Capabilities

- **15 Complete Application Routes** (code-split via `React.lazy`):
  - **Public:** Landing Page (`/`), Sign Up (`/signup`), Login (`/login`), Password Reset (`/reset-password`)
  - **Authenticated Student Workspace:** 3-Step Onboarding (`/onboarding`), Dashboard (`/dashboard`), Career Discovery (`/careers`), Skill Gap Analysis (`/skills`), Personalized Learning Roadmap (`/roadmap`), AI Project Lab (`/projects`), Opportunity Center (`/opportunities`), AI Career Coach (`/coach`), Professional Profile (`/profile`), Progress & Analytics (`/analytics`), Settings (`/settings`)
- **Authentication & Persistence:** Firebase Authentication (Email/Password, Google Sign-In via `GoogleAuthProvider`, password reset) backed by 12 Cloud Firestore collections.
- **Interactive Data Visualizations:** Recharts skill-comparison bar charts, dynamic 4-week (`30`-day) / 12-week (`90`-day) learning velocity area charts, and application funnel breakdowns derived directly from saved Firestore records.
- **Human-in-the-Loop Profile Safety:** The Career Coach never silently mutates student profiles—proposed target role updates or skill additions remain `pending_confirmation` until explicitly approved.
- **Honest Labeling:** AI readiness scores and career fit percentages are explicitly tagged as `AI-Estimated`; opportunity records distinguish curated official portals (`verified_official`) from labeled reference templates (`sample_reference`) without fabricating live listings or deadlines.

---

## 3. Six Specialized Gemini AI Agents + Central Orchestrator

1. **Career Discovery Agent** ([`careerDiscoveryAgent.ts`](server/src/ai/agents/careerDiscoveryAgent.ts)) — Evaluates academic stream, interests, existing skills, and ambitions across **Technology**, **Business**, and **Other Fields**, returning fit percentages (`0–100`), reasoning, qualifications, required skills, and alternative tracks.
2. **Skill Gap Analysis Agent** ([`skillGapAgent.ts`](server/src/ai/agents/skillGapAgent.ts)) — Benchmarks self-reported proficiency against target role expectations, quantifies `readinessEstimate`, prioritizes missing skills (`critical` → `nice_to_have`), estimates study hours, and persists historical assessments.
3. **Learning Roadmap Agent** ([`learningRoadmapAgent.ts`](server/src/ai/agents/learningRoadmapAgent.ts)) — Generates both **30-day intensive sprints** (`4` weekly milestones) and **90-day mastery plans** (`12` weekly milestones across 3 parallel blocks), complete with daily tasks, safe `https://` public study resources, completion tracking, and streak persistence.
4. **Project Recommendation Agent** ([`projectRecommendationAgent.ts`](server/src/ai/agents/projectRecommendationAgent.ts)) — Designs **Beginner**, **Intermediate**, and **Advanced** portfolio projects with problem statements, architecture overviews, milestone stages, GitHub documentation checklists, expected outcomes, and repo link tracking.
5. **Opportunity Discovery Agent** ([`opportunityDiscoveryAgent.ts`](server/src/ai/agents/opportunityDiscoveryAgent.ts)) — Ranks curated internships, fellowships, hackathons, scholarships, and competitions using filters for category, career field, location, work mode (`Remote`, `Hybrid`, `Campus / On-site`), and skills—strictly scoring provided catalog IDs so invented opportunities cannot appear.
6. **Personal Career Coach Agent** ([`careerCoachAgent.ts`](server/src/ai/agents/careerCoachAgent.ts)) — Detects multi-domain queries (`skill_gap`, `learning_roadmap`, `project_recommendation`, `opportunity_discovery`, `career_discovery`), gathers specialist context in parallel via [`orchestrator.ts`](server/src/ai/orchestrator.ts), assists with interview prep, resume guidance, and weekly summaries, and gates profile edits behind explicit student confirmation.

---

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite 7, Tailwind CSS v4, React Router v7, Radix UI (`dialog`, `tabs`, `slot`), Lucide Icons, Recharts, Firebase Web SDK (`firebase/auth`, `firebase/firestore`) |
| **Backend** | Node.js 22, TypeScript, Express 5, Zod v4, Helmet, CORS allowlist, `express-rate-limit`, Firebase Admin SDK (`firebase-admin`) |
| **AI & Orchestration** | Google GenAI SDK (`@google/genai`), `gemini-3.5-flash-lite`, structured JSON schemas + Zod runtime validation, `AbortController` timeouts & disconnect cancellation, quota-safe retry guardrails |
| **Database & Auth** | Firebase Authentication + Cloud Firestore (11 private UID-scoped collections + 1 read-only curated `opportunities` catalog) |
| **Monorepo & QA** | npm workspaces (`shared`, `server`, `client`), Vitest (`37/37` tests), Supertest |
| **Deployment** | Cloudflare Pages (Frontend) + Render Free Web Service (`render.yaml`) or Google Cloud Run / Docker (`Dockerfile`) |

---

## 5. System Architecture & Security Boundaries

```mermaid
flowchart LR
    subgraph ClientBoundary["Browser Trust Boundary (React 19 SPA)"]
        UI["React Frontend\n15 Lazy-Loaded Routes + Recharts"]
        FBWeb["Firebase Web SDK\nEmail/Password + Google OAuth"]
    end

    subgraph ApiSecurityBoundary["Backend Security Boundary (Node 22 + Express 5)"]
        API["Express API Gateway\nHelmet COOP + Strict CORS + 512kb Limit\nRate Limiters: 120/m General, 25/m AI"]
        AuthMW["Authentication Middleware\nverifyIdToken Bearer Check\nAuthoritative UID Injection"]
        ZodVal["Zod Request & URL Validation\nisSafeHttpUrl + Prompt Sanitization"]
    end

    subgraph OrchestratorBoundary["Multi-Agent Orchestration Layer"]
        Orch["Central AI Orchestrator\nIn-Flight Dedup + Context Builder\nAbortSignal Cancellation + Confirmation Gate"]
        A1["1. Career Discovery Agent"]
        A2["2. Skill Gap Agent"]
        A3["3. Learning Roadmap Agent"]
        A4["4. Project Recommendation Agent"]
        A5["5. Opportunity Discovery Agent"]
        A6["6. Personal Career Coach Agent"]
        GClient["GeminiClient\nStructured JSON + Zod Output Check\nQuota Fast-Fail"]
    end

    subgraph ExternalServicesBoundary["Managed Cloud Services (Server-Only Secrets)"]
        Gemini["Google Gemini API\ngemini-3.5-flash-lite"]
        Firestore["Cloud Firestore\n11 UID-Scoped Collections + Curated Catalog\nEnforced by firestore.rules"]
    end

    UI -->|"HTTPS + Firebase ID Token"| API
    UI --> FBWeb
    FBWeb -->|"ID Token"| UI
    API --> AuthMW --> ZodVal --> Orch
    Orch --> A1 & A2 & A3 & A4 & A5 & A6
    A1 & A2 & A3 & A4 & A5 & A6 --> GClient
    GClient -->|"Server-Side GEMINI_API_KEY"| Gemini
    Orch -->|"UID-Scoped Admin SDK Writes"| Firestore
    ZodVal -->|"CRUD Routes"| Firestore
```

For deeper internal design details, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## 6. Application Screenshots

*All screenshots below were captured from the live running application at `1280×800` using a synthetic demo profile (`Ananya Verma`, `AI/ML Engineer`) and genuine Gemini + Firestore outputs, with zero credentials or personal data exposed.*

### Landing, Login & Sign Up
| Landing Page (`/`) | Login (`/login`) | Sign Up (`/signup`) |
|---|---|---|
| ![Landing Page](docs/screenshots/landing.png) | ![Login Page](docs/screenshots/login.png) | ![Sign Up Page](docs/screenshots/signup.png) |

### Core Student Workspace & Multi-Agent Features
| Student Dashboard (`/dashboard`) | Analytics Dashboard (`/analytics`) |
|---|---|
| ![Student Dashboard](docs/screenshots/dashboard.png) | ![Analytics Dashboard](docs/screenshots/analytics.png) |

| Career Discovery (`/careers`) | Skill Gap Analysis (`/skills`) |
|---|---|
| ![Career Discovery](docs/screenshots/career-discovery.png) | ![Skill Gap Analysis](docs/screenshots/skill-gap.png) |

| Learning Roadmap (`/roadmap`) | Project Lab (`/projects`) |
|---|---|
| ![Learning Roadmap](docs/screenshots/learning-roadmap.png) | ![AI Project Lab](docs/screenshots/project-lab.png) |

| Opportunity Center (`/opportunities`) | AI Career Coach (`/coach`) |
|---|---|
| ![Opportunity Center](docs/screenshots/opportunities.png) | ![AI Career Coach](docs/screenshots/career-coach.png) |

---

## 7. Repository Structure

```text
CareerPilot AI/
├── shared/                      # Shared TypeScript types, Zod schemas, catalog & zero-dep utils
├── server/                      # Express 5 API, Firebase Admin, GeminiClient, 6 agents, orchestrator
├── client/                      # React 19 + Vite + Tailwind SPA + Cloudflare Pages _headers/_redirects
├── docs/
│   ├── screenshots/             # Genuine UI screenshots embedded in README
│   ├── ARCHITECTURE.md          # System, multi-agent routing, and Firestore data model
│   ├── SECURITY.md              # Auth, UID isolation, rules, API & AI security controls
│   ├── FREE_HOSTING_DEPLOYMENT.md # ₹0 Cloudflare Pages + Render Free deployment guide
│   └── DEPLOYMENT.md            # Docker & Google Cloud Run deployment guide
├── scripts/
│   └── verify-prod-config.mjs   # Production bundle secret scanner & manifest validator
├── Dockerfile                   # Multi-stage non-root Cloud Run container
├── render.yaml                  # Render Free Node.js Blueprint
├── firebase.json                # Firestore rules & indexes entrypoint
├── firestore.rules              # Strict uid-scoped security rules
├── firestore.indexes.json       # Composite query indexes
├── .node-version                # Pins Node.js 22 for Cloudflare Pages & Render
└── .env.example                 # Safe environment variable template
```

---

## 8. Installation & Local Setup

### Prerequisites
- **Node.js `>= 22.0.0`** and npm `10+`
- A **Google Gemini API key** (`GEMINI_API_KEY`)
- A **Firebase project** with Authentication (**Email/Password** and **Google** providers) and **Cloud Firestore** enabled

### Local Setup
```bash
git clone https://github.com/Aditya-6286/promptwar.git
cd promptwar
npm install
cp .env.example .env
```

Fill in `.env` with your local credentials (never commit `.env` or credential JSON files), then launch both servers:

```bash
npm run dev
```

- **Frontend (Vite):** `http://localhost:5173` (proxies `/api/*` to port `8080`)
- **Backend (Express):** `http://localhost:8080` (`GET /api/health`, `GET /api/health/ready`)

> **Local Emulators & Offline Sandbox:**
> - For Firebase Emulator Suite, set `FIRESTORE_EMULATOR_HOST=127.0.0.1:8081`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`, and `VITE_USE_FIREBASE_EMULATORS=true`, then run `firebase emulators:start --only auth,firestore`.
> - For UI exploration without Firebase credentials in development, set `ALLOW_LOCAL_DEV_MODE=true` (`NODE_ENV=development` only—hard-disabled in production).

---

## 9. Environment Variables (`.env.example`)

Copy [`.env.example`](.env.example) to `.env`. Secrets stay strictly on the backend; only `VITE_*` variables are exposed to Vite client builds:

| Variable | Scope | Secret | Purpose |
|---|---|---|---|
| `PORT` | Backend | No | HTTP listener port (`8080` locally, dynamic on Render/Cloud Run) |
| `NODE_ENV` | Backend | No | `development` or `production` |
| `CLIENT_ORIGIN` | Backend | No | Comma-separated allowed CORS origins in production |
| `AI_TIMEOUT_MS` / `API_TIMEOUT_MS` | Backend | No | Per-request timeout caps (`90000` / `15000` ms) |
| `GEMINI_API_KEY` | Backend | **Yes** | Google Gemini API key (server-only) |
| `GEMINI_MODEL` | Backend | No | Active model ID (`gemini-3.5-flash-lite`) |
| `GEMINI_THINKING_BUDGET` | Backend | No | Thinking token budget (`0`, automatically omitted for `flash-lite`) |
| `FIREBASE_PROJECT_ID` | Backend | No | Target Firebase project ID |
| `GOOGLE_APPLICATION_CREDENTIALS` | Backend (Local / Secret File) | **Yes** | Path to service-account JSON kept outside the repo (or Render `/etc/secrets/...`) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Backend (Cloud Env) | **Yes** | Single-line service-account JSON string for managed PaaS deployments |
| `ALLOW_LOCAL_DEV_MODE` | Backend | No | Development-only memory fallback (`false` in production) |
| `VITE_FIREBASE_*` | Frontend | Public | Firebase Web SDK app config (`API_KEY`, `AUTH_DOMAIN`, `PROJECT_ID`, `STORAGE_BUCKET`, `MESSAGING_SENDER_ID`, `APP_ID`, `MEASUREMENT_ID`) |
| `VITE_API_BASE_URL` | Frontend | Public | Backend base URL when deployed separately (e.g., Render URL on Cloudflare Pages; leave blank locally) |

---

## 10. Testing & Build Commands

```bash
# Typecheck across shared, server, and client
npm run typecheck

# Run full Vitest suite (shared 7/7, server 22/22, client 8/8 = 37 tests)
npm test

# Full monorepo production build (shared + server + client)
npm run build

# Split-platform builds
npm run build:client   # Builds shared + client/dist (Cloudflare Pages)
npm run build:server   # Builds shared + server/dist (Render Free)

# Validate production manifests, rules, .dockerignore, and scan client/dist for secret markers
npm run verify:prod
```

---

## 11. Security Features

- **Server-Verified Authentication:** Every private `/api/*` and `/api/ai/*` route enforces Firebase ID token verification via `requireAuth` (`auth.verifyIdToken`), deriving `uid` solely from the verified token.
- **Strict UID Isolation (IDOR Prevention) & Rules:** Ownership checks across all 11 private collections in [`store.ts`](server/src/services/store.ts) and [`firestore.rules`](firestore.rules) prevent cross-user reads/writes and block `uid` changes on update.
- **API & Input Hardening:** Helmet headers with `Cross-Origin-Opener-Policy: same-origin-allow-popups`, exact `CLIENT_ORIGIN` CORS allowlist (with trailing-slash normalization and zero `localhost` fallback in production), dual rate limiters (`120/min` general, `25/min` AI), `512kb` JSON limit, and Zod validation with `isSafeHttpUrl` blocking `javascript:` / `data:` URLs.
- **Prompt-Injection & Quota Guardrails:** `sanitizeUntrustedInput()` strips control tags before wrapping user queries in `<student_input>` delimiters; Gemini calls enforce timeouts, HTTP disconnect `AbortSignal` propagation (`499`), Zod output validation, and zero retries on quota exhaustion (`429 AI_QUOTA_EXCEEDED`).
- **Secret Hygiene:** Backend secrets are excluded via [`.gitignore`](.gitignore) and [`.dockerignore`](.dockerignore), redacted in production logs and `/api/health` responses, and scanned automatically by [`scripts/verify-prod-config.mjs`](scripts/verify-prod-config.mjs). See [`docs/SECURITY.md`](docs/SECURITY.md).

---

## 12. ₹0 Free Hosting Deployment Architecture

CareerPilot AI supports **zero-cost hosting** across Cloudflare Pages Free + Render Free + Firebase Spark + Gemini API Free Tier without requiring Google Cloud billing:

1. **Frontend — Cloudflare Pages Free**
   - **Root directory:** `.`
   - **Build command:** `npm run build:client`
   - **Build output directory:** `client/dist`
   - **Required env vars:** `NODE_VERSION=22`, `VITE_API_BASE_URL=https://<your-render-service>.onrender.com`, and public `VITE_FIREBASE_*` keys.
   - SPA routing (`_redirects`) and OAuth-safe COOP headers (`_headers`) are automatically bundled from [`client/public/`](client/public).
2. **Backend — Render Free Node.js Web Service** ([`render.yaml`](render.yaml))
   - **Build command:** `npm ci --include=dev && npm run build:server`
   - **Start command:** `npm run start`
   - **Health check path:** `/api/health`
   - **Required env vars:** `NODE_ENV=production`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `FIREBASE_PROJECT_ID`, `CLIENT_ORIGIN=https://<your-pages-domain>.pages.dev`, `GEMINI_API_KEY`, and `FIREBASE_SERVICE_ACCOUNT_JSON` (or Render Secret File at `GOOGLE_APPLICATION_CREDENTIALS`).
3. **Firebase Wiring:** Add your `*.pages.dev` hostname to **Firebase Console → Authentication → Settings → Authorized domains** and deploy [`firestore.rules`](firestore.rules) + [`firestore.indexes.json`](firestore.indexes.json).

- Full ₹0 setup steps & free-tier caveats (such as Render Free ~30–60s cold starts after 15 min idle): [`docs/FREE_HOSTING_DEPLOYMENT.md`](docs/FREE_HOSTING_DEPLOYMENT.md)
- Alternative single-container **Docker + Google Cloud Run** guide: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md)

---

## 13. Future Enhancements

- Live external internship & hackathon API feed connectors (replacing/augmenting curated records while preserving strict link & deadline verification).
- Exportable PDF / Markdown career readiness & project portfolio dossiers.
- Automated email/push deadline notifications via background job queues.
- GitHub OAuth repository syncing in Project Lab for automatic commit milestone verification.

---

## 14. Team & Contributing

Built by **Aditya** ([`@Aditya-6286`](https://github.com/Aditya-6286/promptwar)) for student career guidance and competition showcase.

### Contributing Workflow
1. Fork or branch from `main`.
2. Keep secrets strictly in `.env` (never commit `.env` or service-account JSONs).
3. Run all checks cleanly before opening a PR:
   ```bash
   npm run typecheck && npm test && npm run build && npm run verify:prod
   ```
