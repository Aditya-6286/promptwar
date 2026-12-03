# CareerPilot AI — Architecture

## 1. System Overview

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    React 19 + Vite + Tailwind v4 SPA                    │
│   15 Lazy-Loaded Routes | Recharts | ErrorBoundary | Firebase Web Auth  │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ HTTPS + Firebase ID Token (Bearer)
┌──────────────────────────────────▼──────────────────────────────────────┐
│                   Node.js 22 + Express 5 REST API                       │
│  Helmet · Strict CORS · Rate Limiters · Request Timeouts · Zod Schemas  │
│                                                                         │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                 Central AI Agent Orchestrator                     │  │
│  │  Request Dedup · Compact Context · Parallel/Sequential Routing    │  │
│  └──┬──────────┬──────────┬──────────┬──────────┬──────────┬─────────┘  │
│     │          │          │          │          │          │            │
│  Career     Skill      Learning   Project   Opportunity  Career         │
│ Discovery    Gap       Roadmap      Lab      Matching    Coach          │
│   Agent     Agent       Agent      Agent      Agent      Agent          │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
             ┌──────────────────┴──────────────────┐
             ▼                                     ▼
   Google Gemini API                     Firebase Admin / Firestore
 (@google/genai + JSON Schema)           (12 User-Scoped Collections)
```

---

## 2. Multi-Agent Orchestration & Guardrails

1. **Prompt-Injection & Input Guardrails**: `sanitizeUntrustedInput()` strips control tags (`<system>`, `</student_input>`, etc.) and bounds user input length before wrapping student queries in `<student_input>` tags.
2. **Request Deduplication**: Concurrent identical AI requests for the same `(uid, operation, key)` share a single in-flight promise.
3. **Parallel vs. Sequential Coordination**:
   - **90-Day Mastery Roadmaps** split into three 30-day phases executed in parallel via `Promise.all` and merged into sequential Days `1..90` across Weeks `1..12`.
   - **Personal Career Coach** detects multi-domain queries (`skill_gap`, `learning_roadmap`, `project_recommendation`, `opportunity_discovery`, `career_discovery`), gathers domain summaries in parallel, and synthesizes a unified, student-readable response sequentially.
4. **Confirmation-Gated Profile Writes**: Profile edits proposed by the Career Coach (`update_target_role`, `add_skill`) remain `pending_confirmation` until explicitly confirmed by the student.
5. **Timeouts, Cancellation & Quota-Safe Retries**: `GeminiClient` enforces `AbortSignal` timeouts (`AI_TIMEOUT_MS`), propagates HTTP client-disconnect aborts (`499 REQUEST_CANCELLED`), skips `thinkingConfig` for `flash-lite` models, and performs at most one backoff retry strictly on transient rate/capacity errors—never retrying quota exhaustion (`429 AI_QUOTA_EXCEEDED`).
6. **Opportunity Authenticity**: `OpportunityDiscoveryAgent` ranks only catalog records loaded from Firestore / `CURATED_OPPORTUNITIES` (filtered by category, career track, location, work mode, and skills) and preserves explicit `verified_official` vs `sample_reference` metadata.

---

## 3. Cloud Firestore Collections (12)

| Collection | Key / Scope | Purpose |
|---|---|---|
| `users` | `uid` doc ID | Account metadata and notification/AI preferences |
| `profiles` | `uid` doc ID | Academic stream, career goals, skills, learning preferences |
| `career_paths` | `uid` field | Saved AI career recommendations and reasoning |
| `skill_assessments` | `uid` field | AI-estimated skill gap reports |
| `roadmaps` | `uid` field | 30-day & 90-day roadmap metadata, streak, milestones |
| `learning_tasks` | `uid` field | Daily study tasks (`1..30` or `1..90`) |
| `projects` | `uid` field | Saved projects, status, milestones, GitHub repo links |
| `opportunities` | Public catalog | Curated official portals & labeled sample references |
| `applications` | `uid` field | Tracked applications, statuses, reminder dates |
| `agent_memory` | `uid` doc ID | Compact cross-agent student memory & weekly summary |
| `chat_history` | `uid` field | Persistent AI Coach sessions & action proposals |
| `notifications` | `uid` field | Deadline reminders, roadmap alerts, weekly summaries |

All 11 private collections enforce `request.auth != null` and immutable `uid` ownership in `firestore.rules`.
