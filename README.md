# BriefReady

> **Know what's confirmed. Ask for the rest.**

BriefReady is a requirement-clarification web application for freelancers and small project teams.

It takes a vague client project request and turns it into a structured review that separates:

- **Confirmed requirements**
- **Unclear wording**
- **Missing decisions**
- **Vague terms**
- **Client questions**
- **A draft brief built only from verified information**

The core principle is simple:

> **Missing information should be clarified, not invented.**

---

## Live Demo

**Application:** https://br-we-ce.vercel.app/

**Repository:** https://github.com/Hamsini242007/BR-WeCE

No account or sign-in is required.

---

## Problem

Freelancers and small teams often receive project requirements through informal messages such as:

> "Build a modern website quickly."

Such requests may not specify:

- Number of pages
- Required features
- Target audience
- Content ownership
- Budget
- Deadline
- Design expectations
- Hosting requirements
- Definition of completion

If these details are guessed, the client and developer can end up with different expectations, causing rework, scope creep and delays.

BriefReady addresses this problem before development begins. This follows the original Round 1 concept of separating known information from unresolved requirements rather than silently filling gaps.

---

## How It Works

```text
Client Request
      ↓
Landing Page
      ↓
AI + Rule-Based Analysis
      ↓
Evidence Validation
      ↓
Confirmed / Unclear / Missing
      ↓
Highlighted Request + Checklist
      ↓
Draft Brief + Client Questions
```

### 1. Paste

The user pastes one client project request.

### 2. Analyze

The request is sent to the serverless analysis endpoint.

The system combines:

- AI-based structured extraction
- Fixed vague-word detection
- Decision-slot checking
- Server-side evidence validation

### 3. Validate

Every extracted requirement that claims to be supported by the request must contain a quote that actually exists in the original request.

Unsupported claims cannot remain **Confirmed**.

### 4. Review

The original request is displayed with:

- Confirmed
- Unclear
- Vague

highlighting.

Text labels are used alongside colours so classification is not dependent on colour alone.

### 5. Generate the Brief

The draft brief is created from **verified Confirmed information only**.

Unresolved information is explicitly marked:

> `To be confirmed`

### 6. Ask the Client

The application generates questions for unresolved decision slots.

The user can copy the questions and send them to the client.

---

## Current Features

| Feature | Status |
|---|---|
| Paste a project request | Implemented |
| AI requirement extraction | Implemented |
| Structured JSON analysis | Implemented |
| Server-side evidence validation | Implemented |
| Fixed vague-word detection | Implemented |
| 47 decision slots | Implemented |
| Confirmed / Unclear / Missing classification | Implemented |
| Original request alongside analysis | Implemented |
| Highlighted requirement review | Implemented |
| Editable draft brief | Implemented |
| "To be confirmed" unresolved fields | Implemented |
| Copy brief | Implemented |
| Client questions | Implemented |
| Rule-based fallback | Partial |
| Customisable checklist | Round 3 |
| PDF / Word export | Round 3 |
| Prioritised client questions | Round 3 |

The Round 2 build deliberately kept the checklist fixed and implemented the basic copyable brief and question workflow, while the three larger improvements were reserved for Round 3.

---

## Technical Architecture

```text
┌──────────────────────────────┐
│          Browser             │
│                              │
│  Landing Page → Results Page │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│    Vercel Serverless API     │
│       /api/analyze           │
│                              │
│  • Vague-word rules          │
│  • AI request                │
│  • Structured extraction     │
│  • Evidence validation       │
└──────────────┬───────────────┘
               │
               ▼
┌──────────────────────────────┐
│       Adaption API           │
│       DeepSeek V4 Flash      │
└──────────────────────────────┘
```

### Technology Stack

- **React 19.3.1** — frontend
- **Vite 8.4.2** — build tool
- **Tailwind CSS 4.3.5** — styling
- **JavaScript** — application and serverless logic
- **Vercel** — hosting and serverless API
- **Adaption API** — AI requirement extraction
- **DeepSeek V4 Flash** — configured AI model
- **JSON** — decision-slot data
- **Node.js test runner** — automated testing
- **Git + GitHub** — version control

The implemented architecture and technology choices are documented in the Round 2 submission.

---

## Preventing AI Hallucinations

A major design decision in BriefReady is that the AI does **not directly write the final brief**.

Instead:

1. The AI extracts structured information.
2. Each extracted item must provide supporting text.
3. The server checks whether that supporting text exists in the original request.
4. Unsupported information is rejected or marked unresolved.
5. The final brief is generated only from verified information.

This prevents plausible AI-generated assumptions from being presented as client requirements.

### Example

Input:

> "Build a modern bakery website quickly with a gallery."

BriefReady can identify:

**Confirmed**
- Bakery website
- Gallery

**Vague**
- "modern"
- "quickly"

**Missing**
- Number of pages
- Deadline
- Budget
- Content provider
- Definition of done

Instead of deciding what "modern" or "quickly" means, BriefReady asks the client.

---

## Responsible Design

### Privacy

- No user accounts
- No database
- Requests are not stored by the application

### Security

The AI API key is kept on the server rather than exposed in frontend code.

### Human Oversight

The system assists the user rather than automatically communicating with clients.

The user reviews and edits the generated brief before using it.

### Honesty

A requirement is treated as confirmed only when supporting evidence exists in the original request.

### Accessibility

Classification uses text labels in addition to colour.

These principles were carried from the Round 1 proposal into the working Round 2 implementation.

---

## Reliability & Testing

The project includes automated tests using the Node.js built-in test runner.

Round 2 testing covered:

- Evidence validation
- Vague-word detection
- Missing decision-slot detection
- Fallback behaviour when the AI service is unavailable

The Round 2 build included **75 automated tests** and was tested against **20 sample requests**.

A rule-based fallback can still produce unresolved-requirement results when the AI service is unavailable, although its confirmed-requirement extraction is currently limited.

---

## Round 3 Roadmap

### 1. Customisable Checklist

Users will be able to remove decision slots that do not apply to their project and restore them later.

The missing items, draft brief and client questions will update automatically.

### 2. Complete Brief + Export

The draft brief will become a structured shareable document with:

- Confirmed requirements
- To-be-confirmed decisions
- Open questions

The user will be able to export it as **PDF or Word**.

### 3. Prioritised Client Questions

Questions will be grouped by priority:

- **High**
- **Medium**

Priority will consider factors such as scope, cost, timeline and delivery impact.

These are meaningful product improvements rather than cosmetic changes and were already defined in the Round 1 roadmap.

---

## Project Scope

Current version:

- Website project requests
- One request at a time
- English language
- No login
- No database

The decision-slot architecture is designed so additional project types can be added later without rebuilding the entire product.

---

## AI & External Services

| Tool / Service | Purpose |
|---|---|
| Adaption API | AI requirement extraction |
| DeepSeek V4 Flash | Structured requirement analysis |
| Vercel | Hosting + serverless API |
| GitHub | Source control |
| React / Vite / Tailwind | Frontend |
| Node.js Test Runner | Automated testing |

The project received access to Adaption's hackathon credits, which enabled the AI-powered analysis used in the Round 2 build.

AI coding assistance used during development included ChatGPT and Claude, as disclosed in the Round 2 submission.

---

## Team

### NavaHanana

**Hamsini Lalith Karkera**
Frontend & UI/UX

- Landing page
- Results page
- Request highlighting
- Decision checklist interface
- Editable brief interface
- Copy controls
- Frontend integration

**Nithika Satheesha Mendon**
Data, Rules & AI / Backend

- Decision-slot data
- Vague-word detection
- AI analysis API
- Evidence validation
- Backend reliability and testing

The Round 2 implementation followed the planned separation of frontend/UI work and data/rules/AI work.

---

## Development Philosophy

BriefReady is built around one rule:

> **Never turn an assumption into a requirement.**

AI is used to accelerate analysis, while deterministic rules and server-side validation provide a safety layer around the model output.

The goal is not to generate the most elaborate project brief.

The goal is to make it obvious:

**What do we actually know, and what do we still need to ask?**

---

## License

This project was developed as part of the **CodeEncoders Hackathon** by Team NavaHanana.