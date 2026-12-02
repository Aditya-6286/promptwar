# CareerPilot AI — Architecture

## 1. Monorepo Structure

- `shared/` (`@careerpilot/shared`): Shared TypeScript interfaces, Zod request/payload schemas, curated Career Directory across Technology, Business, and Other Fields, and curated Opportunity Portal catalog.
- `server/` (`@careerpilot/server`): Node.js + Express REST API, Firebase Admin token verification, Central AI Orchestrator, 6 Gemini agent modules, and Cloud Firestore persistence service.
- `client/` (`@careerpilot/client`): React + Vite + Tailwind SPA with 14 routes, Recharts visualizations, Firebase Auth context, and responsive dark-navy UI.

---

## 2. Central AI Orchestrator & 6 Specialised Agents

All AI requests flow through `server/src/ai/orchestrator.ts`:

1. **Authenticate & Load Compact Context**: `contextBuilder.ts` aggregates compact summaries from `profiles`, `agent_memory`, `skill_assessments`, `roadmaps`, `projects`, and `applications` to minimize token usage.
2. **Route & Coordinate**: Direct specialist endpoints invoke the corresponding agent; Career Coach queries detect domain intents (`skill_gap`, `learning_roadmap`, `project_recommendation`, `opportunity_discovery`, `career_discovery`) and pass coordinated specialist summaries.
3. **Structured JSON Generation**: `geminiClient.ts` calls `@google/genai` with `responseMimeType: 'application/json'`, `responseJsonSchema`, and exponential backoff retries on `429`/`503`.
4. **Validate & Persist**: Every response is validated via Zod before persistence to Firestore and `agent_memory`.
5. **Confirmation Gate**: Coach-proposed profile updates (`update_target_role`, `add_skill`) are returned as `pending_confirmation` actions and only applied when the student clicks **Confirm**.

---

## 3. Cloud Firestore Collections (12)

| Collection | Key / Scope | Purpose |
|---|---|---|
| `users` | `uid` doc ID | Account metadata and notification/AI preferences |
| `profiles` | `uid` doc ID | Personal, academic, career, skills, learning info |
| `career_paths` | `uid` field | Saved AI career recommendations and reasoning |
| `skill_assessments` | `uid` field | AI-estimated skill gap reports |
| `roadmaps` | `uid` field | 30-day roadmap metadata, streak, milestones |
| `learning_tasks` | `uid` field | Individual Day 1–30 study tasks |
| `projects` | `uid` field | Saved projects, status, milestones, GitHub links |
| `opportunities` | Public catalog | Curated official portals & labeled sample records |
| `applications` | `uid` field | Tracked applications, statuses, reminder dates |
| `agent_memory` | `uid` doc ID | Compact cross-agent student memory |
| `chat_history` | `uid` field | Persistent AI Coach sessions & action proposals |
| `notifications` | `uid` field | Deadline reminders and milestone alerts |

Security rules in `firestore.rules` enforce strict `request.auth.uid` ownership for all private collections.
