# BriefReady

> **Know what's confirmed. Ask for the rest.**

BriefReady is a requirement-clarification web app for freelancers and small project teams. You paste one client project request; it separates what the client actually said from what is still unknown, and turns that into a checklist, prioritised client questions, an editable brief (PDF / Word) and a ready-to-use prompt for AI development tools.

Core rule: **never turn an assumption into a requirement.** Missing information is clarified, not invented.

**Live app:** https://br-we-ce.vercel.app/ (no sign-in) · **Repository:** https://github.com/Hamsini242007/BR-WeCE

Team NavaHanana — CodeEncoders Hackathon (Round 3: The Finish)

---

## What it does

1. **Paste** a client request (up to 20,000 characters, live counter).
2. **Analyse**: an AI model extracts structured requirements; our code verifies every one against the original text.
3. **Review**: the request is highlighted as **Confirmed** (green), **Unclear** (orange) or **Vague** (red). Each confirmed item shows its exact supporting quote.
4. **Tailor the checklist**: 47 decision slots in 8 categories. Remove unresolved items that do not apply; counts, questions and brief update at once.
5. **Ask the client**: questions for unresolved items only, grouped into **High**, **Medium** and **Other** priority, with Copy per group and Copy All.
6. **Draft the brief**: readable sentences built only from confirmed items; everything else listed under **TO BE CONFIRMED**. Edit it, copy it, or download as **PDF** or **Word (.docx)**.
7. **Build with AI**: generate a structured prompt from confirmed requirements only, with instructions not to invent anything.

## Features

| Area | Feature |
|---|---|
| Input | Empty-request check; 20,000-character limit (browser and server); request kept when pressing Back |
| Analysis | AI extraction (strict JSON schema, temperature 0, 30 s timeout); evidence-first validation; negation and conflict handling; 60-term vague-word lexicon; 47 decision slots; Confirmed / Unclear / Missing |
| Fallback | Automatic rule-based extractor if the AI key is missing or the AI fails, errors or times out (with a warning banner) |
| Review | Highlighted request with legend; checklist with supporting quotes and live counts |
| Improvement 1 | Removable checklist items; High / Medium / Other question groups; copy controls |
| Improvement 2 | Natural-language editable brief; PDF export (jsPDF); Word export (docx) |
| Improvement 3 | AI development prompt from confirmed requirements, with Copy |
| Care | Loading and error states; reduced-motion support; no database, no accounts |

## How it prevents invented requirements

- **The AI extracts; code decides.** The model never writes the brief, the questions or the prompt.
- **Every quote is checked** against the pasted text, and every value must sit inside its quote (word-boundary matching, so "5" is not taken from "50").
- **Negation guard:** "Do not include a payment gateway" is never a requested feature. Double negatives and contradictions stay Unclear.
- **Missing comes from the slot list:** a slot with no verified value is Missing, so the model cannot hide a gap.
- **Same rules for the fallback:** AI and rule-based paths both pass through the same slot checker.
- **Outputs are built by templates** from validated items only.

## Architecture

```text
Browser (React)  ──POST {requestText}──▶  /api/analyze (Vercel serverless)
                                            • input checks (400 / 405 / 413)
                                            • vague-word detection
                                            • AI extraction (Adaption API, deepseek-v4.1-flash-1017)
                                            • evidence validation + negation guard
                                            • rule-based fallback if AI fails
        ◀── { mode, results[47], vagueMatches, warning? } ──
Browser derives highlights, checklist, questions, brief, exports and prompt from the validated response.
```

`POST /api/analyze` returns `mode` (`ai` or `fallback`), `results` (one entry per slot with status, value, evidence, priority and question), `vagueMatches`, and in fallback mode a `warning` and short diagnostic.

**Stack:** React 19.3.1 · Vite 8.4.2 · Tailwind CSS 4.3.5 · jsPDF 4.2.1 · docx 9.17.0 · Vercel · Node.js test runner · ESLint.

## Repository layout

| Path | Contents |
|---|---|
| `api/analyze.js` | Serverless endpoint: validation, AI call, fallback, response |
| `shared/requestLimits.js` | 20,000-character constant shared by browser and server |
| `src/LandingPage.jsx`, `src/ResultsPage.jsx` | The two screens |
| `src/data/decisionSlots.json` | 47 slots with category, label, question and priority (11 High, 19 Medium, 17 Low) |
| `src/utils/` | `slotChecker`, `negationGuard`, `vagueWordMatcher`, `ruleBasedExtractor`, `requestHighlighter`, `extractionPrompt`, `exportBrief`, and tests |
| `eval/` | Evaluation cases, scoring and baseline |
| `scripts/verify-model-response.js` | Live-model check |

## Run it locally

Requires Node.js 22.

```bash
npm install
npm run dev          # http://localhost:5173
```

Optional: create `.env` with

```text
ADAPTION_API_KEY=your-key
# ADAPTION_MODEL=deepseek-v4.1-flash-1017   (default)
```

Without a key the app still runs in rule-based fallback mode.

## Test

```bash
npm test              # 92 automated tests (Node.js built-in runner)
npm run eval          # 28 cases, 59 expected slot results
npm run verify:model  # sends 3 requests to the live model (needs a key)
npm run lint
npm run build
```

- All 92 tests pass; the evaluation set scores 59/59 with 0 wrongly confirmed and 0 wrongly missed.
- The evaluation measures our validation code, not the live model, hence `verify:model`.
- The React screens (checklist removal, brief templates, exports, AI prompt) are tested by hand, not automatically.

## Deploy

Import the repository into Vercel and set `ADAPTION_API_KEY` as an environment variable.

## Privacy and security

- No accounts, no database; the application does not store or log requests.
- The AI call sets `store: false`. The request text is sent to a third-party AI service for analysis.
- The API key stays on the server. Only POST is accepted; type and length are validated; the model must answer in a strict JSON schema and its output is validated.
- React renders all text as plain text.

## Known limitations

- Refreshing the page clears everything (no storage by design); Back keeps the request.
- No restore for removed checklist items; removing an item rebuilds the brief, replacing earlier manual edits.
- Priorities are fixed per slot, not recalculated per request.
- The PDF shows the ₹ symbol as "¹" (standard PDF font); Word export is correct.
- Exports are plain text without styled headings.
- The AI prompt omits unresolved decisions and is not editable on screen.
- The fallback favours precision: it finds fewer details, leaves full dates Unclear and can miss conflicting values for one slot.
- "Try again" after an error reloads the page and loses the text.
- No rate limiting; no on-page notice that text is analysed by an AI service; no formal accessibility audit or screen-reader test.
- Website requests only, English only, one request at a time.
- No formal user feedback was collected.

## Roadmap

1. AI-processing notice, "review before use" note, rate limiting.
2. Restore removed items; keep brief edits on checklist changes; "Try again" keeps the text.
3. Unicode PDF export; formatted PDF/Word brief; "Open decisions" in the AI prompt.
4. Structured freelancer feedback; project-type-aware checklists; smarter priorities.
5. More project types and languages; work division; client-facing answer link.

## AI and external services

Adaption API with DeepSeek V4.1 Flash, model ID deepseek-v4.1-flash-1017 (the Round 2 model stopped working and was replaced; hackathon allowance of 500K tokens) · Vercel · GitHub · React, Vite, Tailwind · jsPDF · docx. AI coding assistants (ChatGPT and Claude) were used during development and documentation. The brief, questions and AI prompt are built by our own code, not by an AI model.

## Team

- **Hamsini Lalith Karkera** — frontend and UI/UX: landing and results pages, highlighting, removable checklist, priority-grouped questions, brief with PDF/Word export, AI prompt, Back-preserves-request.
- **Nithika Satheesha Mendon** — backend and analysis logic: AI extraction, evidence-first validation, negation guard, rule-based fallback, limits and timeout, decision slots, vague-word detection, tests and evaluation set.
- Both: integration, testing, documentation.

Developed for the CodeEncoders Hackathon by Team NavaHanana.
