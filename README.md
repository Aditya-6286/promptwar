# CareerPilot AI

**From Career Confusion to Career Confidence.**

CareerPilot AI is a full-stack **Agentic Career Operating System** built for college students across Engineering, Arts, Science, Commerce, Management, postgraduate programs, and fresh graduates. It pairs a unified student workspace in Cloud Firestore with a central **Multi-Agent AI Orchestrator** powered by Google Gemini.

---

## Key Features

- **14 Complete Application Pages**:
  - Public: Landing Page, Sign Up, Login & Password Reset
  - Authenticated: Student Onboarding Wizard, Personalized Dashboard, Career Discovery, Skill Gap Analysis, 30-Day Learning Roadmap, AI Project Lab, Opportunity Center, AI Career Coach, Professional Profile, Progress & Analytics, Settings
- **Multi-Agent AI System (6 Specialised Agents + Central Orchestrator)**:
  1. **Career Discovery Agent** — Evaluates academic background, interests, and ambitions across Technology, Business, and Other Fields.
  2. **Skill Gap Analysis Agent** — Compares self-reported competencies against target role benchmarks with clearly labeled `AI-Estimated` readiness scores.
  3. **Learning Roadmap Agent** — Creates 30-day structured study plans with daily objectives, public resource links, weekly milestones, and streak tracking.
  4. **Project Recommendation Agent** — Suggests Beginner, Intermediate, and Advanced projects with architecture overviews, milestone checklists, and GitHub documentation guides.
  5. **Opportunity Discovery Agent** — Scores and explains fit against verified official portals and clearly labeled sample references without fabricating active listings.
  6. **Personal Career Coach Agent** — Context-aware conversational advisor that coordinates specialist insights and requires explicit user confirmation before modifying profile data.
- **Security & Data Isolation**:
  - Firebase Authentication + Firebase Admin ID-token verification middleware
  - Strict `uid`-scoped Cloud Firestore security rules across 12 collections
  - Zod schema validation on all API inputs and AI structured JSON outputs

---

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Radix/shadcn-style primitives, Lucide icons, Recharts, React Router, Firebase Web SDK
- **Backend**: Node.js, TypeScript, Express, Zod, Helmet, Express Rate Limit, Firebase Admin SDK
- **AI**: Google Gemini API (`@google/genai`) with structured JSON generation & retry handling
- **Database**: Firebase Authentication + Cloud Firestore
- **Deployment**: Docker + Google Cloud Run

---

## Local Setup

### Prerequisites
- Node.js >= 20 LTS (`v22` recommended)
- A Google Gemini API key
- A Firebase project with Authentication (Email/Password) and Cloud Firestore enabled

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Fill in `.env` with your `GEMINI_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON` (or `GOOGLE_APPLICATION_CREDENTIALS`), and `VITE_FIREBASE_*` keys.

> **Local Dev Mode without Firebase credentials**: For offline UI/API exploration during development only, set `ALLOW_LOCAL_DEV_MODE=true` in `.env` (`NODE_ENV=development`). Production always enforces Firebase Auth & Firestore.

### 3. Run in Development
```bash
npm run dev
```
- Frontend Vite server: `http://localhost:5173`
- Backend Express API: `http://localhost:8080`

### 4. Typecheck, Build & Test
```bash
npm run typecheck
npm run build
npm test
```

---

## Documentation
- [Architecture Guide](docs/ARCHITECTURE.md)
- [Google Cloud Run & Firebase Deployment Guide](docs/DEPLOYMENT.md)
