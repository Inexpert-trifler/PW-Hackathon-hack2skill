# AI Learning Companion — Binary Search

> **Teach, Don't Tell.** An AI-powered Socratic tutor that guides learners to discover Binary Search step by step — never giving away the answer prematurely.

---

## Chosen Vertical & Purpose

- **Vertical:** Interactive Education / AI Learning Companion (Binary Search Concept Card).
- **Approach:** Instead of acting as a standard Q&A chatbot, the companion evaluates a learner's written trace of Binary Search, detects specific misconceptions, asks at most one neutral clarifying question on Turn 1, provides up to two progressive hints, and concludes every run (max 3 turns) with an evidence-based **Understanding Summary** and a personalized **Next Step** recommendation.
- **Stretch Features Included:**
  - **Sandboxed Coding IDE (`</> Code IDE`)** executing learner-submitted JavaScript inside an isolated **Web Worker** with network APIs disabled and a `1500ms` infinite-loop timeout.
  - **Live Binary Search Visualizer & Sandbox** with animated `low`, `mid`, and `high` pointers and discarded-range dimming.
  - **Visual Concept Guide** with custom SVG diagrams (`Search Space Halving` and `O(log n)` vs `O(n)` complexity curve).
  - **Dynamic Problem Bank + Random Challenge Generator** (`Q1`–`Q5` + `↻ Random`).

---

## Technology Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | Next.js 16.5.0 (App Router) + React 19 | Single full-stack repository with server-side API route |
| Styling | Tailwind CSS v4 + CSS Custom Properties | Apple-inspired Light & Pro Dark themes with `color-scheme` support |
| AI Model | Google Gemini 3.5 Flash Lite (`@google/generative-ai`) | Fast, free-tier compatible, structured JSON output (`responseMimeType: "application/json"`) |
| Backend Proxy | Next.js Route Handler (`/api/tutor`) | Keeps `GEMINI_API_KEY` strictly on the server; enforces turn/hint/label rules |
| Code Sandbox | Browser Web Worker (`Blob` + `1500ms` timeout) | Isolates learner JS from DOM, `fetch`, `localStorage`, and server |
| Testing | Jest + `ts-jest` + `jsdom` | 80 automated unit, API route, and React component tests (`90.95%` line coverage) |

---

## Setup Instructions

### 1. Clone and install

```bash
git clone https://github.com/Inexpert-trifler/PW-Hackathon-hack2skill.git
cd PW-Hackathon-hack2skill
npm install
```

### 2. Configure environment variables

1. Create a free Gemini API key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Copy `.env.local.example` to `.env.local` and set `GEMINI_API_KEY`:

```bash
cp .env.local.example .env.local
```

### 3. Run locally

```bash
npm run dev
# Open http://localhost:3000
```

### 4. Run tests, lint, and build

```bash
npm test
npm run test:coverage
npm run lint
npm run build
```

### 5. Deploy to Google Cloud Run or Vercel

```bash
# Google Cloud Run (uses included multi-stage non-root Dockerfile)
gcloud run deploy ai-learning-companion \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=your_gemini_api_key_here

# Or Vercel
npx vercel
```

---

## AI Integration & Prompt Architecture

- **Server-Side Proxy (`/api/tutor`):** All Gemini calls run exclusively on the server (`app/api/tutor/route.ts`). The API key is read from `process.env.GEMINI_API_KEY` and is never sent to the browser.
- **Structured JSON Output:** Configured with `responseMimeType: "application/json"` and `temperature: 0.3` returning:
  `{ action, message, misconception, understanding_label, next_step, is_correct }`
- **Dynamic System Prompt (`lib/systemPrompt.ts`):** Injects the Concept Card verbatim, dynamically computed checkpoints for the active problem, hint progression rules, current session counters, and 8 strict behavioral constraints.
- **Application-Enforced Guardrails:** Even if the LLM output drifts, `/api/tutor` enforces:
  - Turn limit (`1..3`), hint limit (`max 2`), and Turn-1-only clarification (`max 1`).
  - Prompt-injection & empty-input redirection (consumes a turn, never a hint).
  - Automatic `solution` reveal on Turn 3 failure or explicit **Show Solution**, with `Getting Started` label and `solution_table`.
  - Clearly labelled rule-based fallback (`⚠️ AI tutor is temporarily unavailable...`) only if the Gemini provider is unreachable or fails.

---

## Security & Privacy

- **API Key Protection:** `GEMINI_API_KEY` is server-only and `.env*` is gitignored.
- **Input Validation & Rate Limiting:** `/api/tutor` validates JSON payloads, bounds message length (`2000` chars), conversation history (`10` items), validates sorted array inputs, and applies per-IP sliding-window rate limiting (`lib/rateLimit.ts`).
- **Sandboxed Code Execution:** The Coding IDE runs user code inside an isolated Web Worker with `fetch`, `XMLHttpRequest`, `WebSocket`, `importScripts`, `indexedDB`, and `caches` blocked and a `1500ms` timeout.
- **Security Headers:** Strict `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy` configured in `next.config.ts`.
- **Zero PII Collection:** No user accounts, logins, or personal student data are collected or stored.

---

## Architecture & Performance

- **Modular Structure:**
  - `hooks/useTutorSession.ts` — `useReducer`-driven session state, `AbortController` request cancellation, and problem switching.
  - `lib/tutorEngine.ts` — Shared prompt-injection detection, plain solution request parsing, input validation, and server-side state-machine enforcement.
  - `lib/codeSandbox.ts` — Isolated Web Worker executor and deterministic PDF/custom test case builder.
  - `lib/conceptCard.ts` — Concept Card source of truth, problem bank, and memoized `solveBinarySearch`.
  - `components/` — Single-responsibility, `React.memo`-optimized UI modules (`HeaderNav`, `HeroBanner`, `ChatInput`, `ChatMessage`, `StatusBar`, `PracticeProblem`, `ArrayVisualizer`, `IdeResultsPanel`, `UnderstandingSummary`), with `CodingIde` and `ConceptOverviewModal` code-split via `next/dynamic`.

---

## Known Limitations & Assumptions

- Session state is held in client React memory and resets on page refresh or **Start New Run**.
- In-browser Coding IDE supports JavaScript (`function binarySearch(arr, target)`).
- Relies on Google Gemini free-tier quota; temporary provider outages fall back to the clearly labelled deterministic solver.
