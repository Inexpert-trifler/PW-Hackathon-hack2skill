# AI Learning Companion — Binary Search

> **Teach, Don't Tell.** An AI-powered tutor that guides learners to understand Binary Search through Socratic questioning — not by giving them the answer.

## Live Demo

> Deploy to Vercel and add the URL here.

---

## Purpose

This application implements the prescribed Socratic tutoring flow from the PromptWars challenge. It assesses a learner's attempt at tracing Binary Search on a fixed array, identifies gaps, and uses progressive hints to guide them toward understanding — never revealing the answer prematurely.

---

## Technology Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Frontend | Next.js 15 (App Router) + React | Single repo, server-side API routes, easy Vercel deployment |
| Styling | Tailwind CSS | Rapid, consistent dark-mode UI |
| AI | Google Gemini 1.5 Flash | Free tier, fast, structured JSON output via `responseMimeType` |
| Backend | Next.js API Route (`/api/tutor`) | API key stays server-side, never exposed to the browser |
| Tests | Jest + ts-jest | 35 unit tests covering state machine, injection detection, reference answer |

---

## Setup Instructions

### 1. Clone and install

```bash
git clone <your-repo-url>
cd ai-learning-companion
npm install
```

### 2. Get a Gemini API key

1. Go to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Create a free API key
3. Copy `.env.local.example` to `.env.local` and paste your key:

```bash
cp .env.local .env.local
# Edit .env.local and replace 'your_gemini_api_key_here' with your key
```

### 3. Run locally

```bash
npm run dev
# Open http://localhost:3000
```

### 4. Run tests

```bash
npx jest
```

### 5. Deploy to Vercel

```bash
npx vercel
# Add GEMINI_API_KEY as an environment variable in the Vercel dashboard
```

---

## AI Integration

### Model

**Gemini 1.5 Flash** via `@google/generative-ai` SDK. The model is called exclusively from the `/api/tutor` server-side route. The API key is never sent to the browser.

### Structured JSON output

The model is configured with `responseMimeType: "application/json"` and `temperature: 0.3`, ensuring deterministic, parseable responses every time. The response schema is:

```json
{
  "action": "clarify | hint | summary | solution | redirect",
  "message": "string",
  "misconception": "string (optional)",
  "understanding_label": "Demonstrated Understanding | Developing | Getting Started | null",
  "next_step": "string | null",
  "is_correct": true | false
}
```

### System prompt architecture

The system prompt (`lib/systemPrompt.ts`) is rebuilt on every request with the current session state injected:

- **Concept Card** — the Binary Search learning material, verbatim, as the sole source of truth
- **Evaluation checkpoints** — all 5 criteria a correct answer must satisfy
- **Hint progression rules** — Hint 1 guides toward the first mid calculation only; Hint 2 guides toward the next iteration without revealing the final index
- **Session state** — current turn, hints given, clarification used, last misconception identified, whether the learner requested the solution
- **Action selection rules** — explicit decision logic for each possible action
- **Hard constraints** — 8 numbered rules the model must never violate (no answer in a hint, no information beyond the Concept Card, etc.)

### Misconception detection

The AI identifies the specific gap in each incorrect answer (e.g., "learner did not update `low` after first comparison") and stores it as `misconception`. The next request injects this into the system prompt via `lastMisconception`, so Hint 2 targets exactly what the learner got wrong.

---

## Interaction Flow

```
Learner submits attempt
        │
        ▼
   Turn 1 (turnCount = 1)
        │
        ├── Fully correct? ──────────────────────────► Summary
        │
        ├── Essential info missing, clarification     ► Clarifying question
        │   not yet used?                               (counts as a turn, not a hint)
        │
        └── Incorrect / partial? ────────────────────► Hint 1
                │
                ▼
   Turn 2 (turnCount = 2)
                │
                ├── Fully correct? ──────────────────► Summary
                └── Still incorrect? ───────────────► Hint 2 (if clarify used in T1: only Hint 1 total)
                        │
                        ▼
           Turn 3 (turnCount = 3) — FINAL
                        │
                        ├── Fully correct? ──────────► Summary
                        └── Still incorrect? ────────► Reveal reference solution + Summary

At any point: "Show Solution" ──────────────────────► Reveal solution immediately + Summary
```

### Understanding labels

| Performance | Label |
|-------------|-------|
| Correct before any hint | **Demonstrated Understanding** |
| Correct after one or more hints | **Developing** |
| Required the worked solution | **Getting Started** |

> A neutral clarifying question does **not** lower the label.

---

## Security

- **API key**: stored only in `GEMINI_API_KEY` environment variable on the server. Never in browser code, frontend bundles, or committed to the repository.
- **Prompt injection**: detected server-side before the AI call using 13 regex patterns (ignore instructions, act as, jailbreak, reveal system prompt, etc.). Flagged messages receive a redirect response without consuming a hint.
- **Turn/hint enforcement**: counters are maintained in React state on the client and re-validated in the API route. The AI cannot exceed these limits even if it tries.
- **Input validation**: the API route validates `turnCount > 3` and returns HTTP 400 before calling the AI.
- **No personal data**: no user information is collected or stored. Conversation history exists only in React state for the duration of the session.

---

## Known Limitations

- The practice problem is fixed (array `[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`). Supporting dynamic problems was out of scope.
- The optional sandboxed code evaluator is not implemented.
- If the Gemini free-tier quota is exhausted, the app falls back to rule-based responses clearly labelled with a ⚠️ warning.
- Multilingual tutoring is not implemented.

---

## Project Structure

```
app/
  api/tutor/route.ts    — Server-side AI call, injection detection, limit enforcement
  page.tsx              — Entry point
  layout.tsx            — HTML shell, metadata
  globals.css           — Tailwind base + custom scrollbar + fade-in animation
components/
  TutorChat.tsx         — Main state machine, chat UI, session management
  ChatMessage.tsx       — Individual message bubble + solution table
  PracticeProblem.tsx   — Always-visible array, target, trace table, formulas
  StatusBar.tsx         — Turn/hint counters, Show Solution button
  UnderstandingSummary.tsx — End-of-run label, explanation, next step, Start New Run
lib/
  types.ts              — All TypeScript types
  conceptCard.ts        — Binary Search concept card, reference answer, hint guidance
  systemPrompt.ts       — Dynamic system prompt builder
__tests__/
  tutorFlow.test.ts     — 35 unit tests
```
