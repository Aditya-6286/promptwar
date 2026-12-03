# CareerPilot AI — Security Architecture & Guardrails

## 1. Authentication & Session Handling

- **Primary Auth**: Firebase Authentication on the frontend issues signed Firebase ID tokens (`auth.currentUser.getIdToken()`), supporting Email/Password registration, login, password reset, and Google Sign-In (`GoogleAuthProvider`).
- **Server-Side Token Verification**: All private `/api/*` and `/api/ai/*` routes pass through `requireAuth` (`server/src/middleware/auth.ts`), which verifies the `Authorization: Bearer <token>` header using `firebase-admin` (`auth.verifyIdToken(idToken)`).
- **Development Fallback Safeguard**: `ALLOW_LOCAL_DEV_MODE` is hard-disabled whenever `NODE_ENV === 'production'` (`!isProduction && process.env.ALLOW_LOCAL_DEV_MODE === 'true'`) and `getStoredDevUser()` on the client returns `null` outside `import.meta.env.DEV`.

---

## 2. Authorization & UID Data Isolation (IDOR Prevention)

- The backend NEVER trusts a client-supplied `uid` in request bodies, query params, or path params when resolving authenticated user ownership. `req.user!.uid` from the verified Firebase token is authoritative.
- Every read, update, and delete on `projects`, `applications`, `learning_tasks`, `roadmaps`, `chat_history`, `notifications`, `profiles`, `users`, `skill_assessments`, `career_paths`, and `agent_memory` explicitly checks ownership (`doc.uid === req.user!.uid`) and returns `404` when a document is missing or belongs to another UID.
- Deleting a project (`DELETE /api/projects/:id`), application (`DELETE /api/applications/:id`), or chat session (`DELETE /api/ai/career-coach/sessions/:id`) targets only that specific document and synchronizes `agent_memory.activeProjectTitles` without disturbing other user data.

---

## 3. Cloud Firestore Security Rules

`firestore.rules` enforces defense-in-depth directly at the database layer:
- Document-keyed user collections (`users/{uid}`, `profiles/{uid}`, `agent_memory/{uid}`) allow access only when `request.auth.uid == uid`.
- Sub-resource collections (`career_paths`, `skill_assessments`, `roadmaps`, `learning_tasks`, `projects`, `applications`, `chat_history`, `notifications`) enforce immutable `uid` ownership (`uidUnchanged()` on update).
- `opportunities/{docId}` grants read-only access to authenticated users (`allow write: if false`).
- Wildcard fallback denies all other reads and writes (`allow read, write: if false`).

---

## 4. API Protection & Transport Hardening

- **HTTP Security Headers**: Configured via `helmet` with `crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }` (supporting Google Sign-In popups) and `x-powered-by` disabled.
- **Strict CORS Allowlist**: Requests with an `Origin` header are checked against `CLIENT_ORIGIN` (comma-separated); unknown origins receive `403 CORS_FORBIDDEN`. Same-origin server requests without an `Origin` header are permitted.
- **Rate Limiting**: General `/api` limiter (`120` requests/min/IP) plus stricter `/api/ai` limiter (`25` requests/min/IP) returning HTTP `429 RATE_LIMITED`.
- **Input & URL Validation**: All write/AI endpoints validate bodies with strict Zod schemas (`validateBody`), limit JSON payloads to `512kb`, and reject `javascript:` or `data:` URLs via `isSafeHttpUrl` (`http:`/`https:` only).
- **Safe Errors & Logs**: Request logs print only method, path, status code, and latency—never `Authorization` headers, tokens, or request bodies. In production, `/api/health` redacts local filesystem error messages and `errorHandler` hides internal error details on `500` responses.

---

## 5. Secret Management

- `GEMINI_API_KEY`, `GOOGLE_APPLICATION_CREDENTIALS`, and `FIREBASE_SERVICE_ACCOUNT_JSON` remain strictly backend-only and are never prefixed with `VITE_` or serialized into client bundles.
- `.gitignore` and `.dockerignore` exclude `.env`, `.env.*` (except `.env.example`), `*.pem`, `*.key`, and service-account JSON patterns.
- `Dockerfile` accepts only public `VITE_FIREBASE_*` build arguments and expects runtime secrets via Cloud Run Secret Manager / environment injection.

---

## 6. Prompt Injection & Gemini Guardrails

- All untrusted student inputs (`focusQuery`, `targetRole`, `skills`, `preferredStack`, chat messages, history) pass through `sanitizeUntrustedInput()`, stripping XML-like control delimiters (`<system>`, `</student_input>`, `<instruction>`, `<prompt>`, `<context>`) and ASCII control bytes before wrapping inside `<student_input>` tags.
- Gemini system instructions explicitly direct the model to treat `<student_input>` strictly as data and enforce structured JSON output validated by Zod before returning or saving to Firestore.
- Profile mutations suggested by the Career Coach remain `pending_confirmation` until confirmed via `POST /api/ai/career-coach/confirm-action`.

---

## 7. Known Operational Limitations

1. **Transitive `@grpc/grpc-js` Audit Advisory (`firebase` Web SDK)**: `npm audit` reports 4 high advisories on `@grpc/grpc-js@1.9.16` pulled transitively by `@firebase/firestore` inside the client `firebase` package (`@firebase/firestore@latest` also pins `~1.9.0`). Browser bundles compiled by Vite do not execute `@grpc/grpc-js`, and the backend `firebase-admin` dependency runs patched `@grpc/grpc-js@1.14.7`.
2. **Firestore Composite Indexes**: `firestore.indexes.json` defines the composite indexes for time-ordered queries; to keep queries functional before `firebase deploy --only firestore:indexes` is run, `store.ts` performs single-field `uid` / `roadmapId` queries with bounded in-memory sorting.
3. **Curated Opportunity Catalog**: CareerPilot AI evaluates a verified static/Firestore catalog (`CURATED_OPPORTUNITIES`) rather than scraping external job boards, ensuring no fabricated deadlines or dead links are presented.
