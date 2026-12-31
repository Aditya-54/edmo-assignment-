# EDMO 360 — Campaign Planner

A human-in-the-loop admissions campaign planner built for **Connected University** (fictional institution, `@example.edu` addresses only). Marketing users turn an event brief into channel budgets, ad copy, a landing page, and a registration form—while the server enforces role access, compliance checks, approval gates, and a full audit trail.

- **API Reference:** [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
- **AI Usage Disclosure:** [AI_USAGE.md](AI_USAGE.md)

---

## What We Built

1. **Event Brief & Quick-Fill** — Structured brief form (event type, program, title, date/time, timezone, audience, registration goal, paid budget) with an optional offline sentence parser to pre-fill fields.
2. **Channel Recommendations** — Generates 4–6 channels (Google Search, Meta, LinkedIn, Retargeting, Organic Social, Email Nurture) with audience, rationale, documented higher-ed CPR assumptions, editable budgets, and live `budget ÷ CPR` totals vs. goal.
3. **Drafts & Live Previews** — Produces ad copy per selected channel, one landing page, and one registration form. Every asset can be edited, regenerated, or approved beside realistic platform previews (Google, Meta, LinkedIn, Retargeting, Email, Landing Page, Form).
4. **Server-Enforced Checks** — Blocks approval on character overflow (Google headline `≤ 30`, description `≤ 90`), prohibited admission/outcome claims, and missing/disabled email-consent fields.
5. **Gated Simulated Launch** — Unlocks only after every asset passes checks and is approved. Requires explicit confirmation, locks the campaign against edits or double-launch, and lists simulated live URLs.
6. **Roles & Audit Trail** — `marketing` (`maya.patel@example.edu`) has full access; `admissions_advisor` (`jordan.lee@example.edu`) is blocked from both UI and API (`403 Forbidden`). Every edit, regeneration, approval, blocked attempt, and launch is logged with user, role, action, and timestamp.

---

## Why Our Approach Is Unique (Research-Backed)

Rather than treating compliance as a single regex check or wrapping an LLM in generic dark-mode UI, our design draws directly from U.S. higher-education law, ad-platform policies, and peer-reviewed anti-spam research:

- **Two-Tier Guardrail Engine** — Guided by classic cost-sensitive spam filtering (*Sahami et al., 1998*; *Androutsopoulos et al., 2000*) and production marketing evaluators (*Amazon MarketingFM / AutoEval, 2025*; *AdaGuard, 2026*), we separate:
  - **Layer 0 (Normalization):** Strips zero-width characters, applies Unicode NFKC normalization, and collapses spaced letters (`g u a r a n t e e d  j o b`) so obfuscated claims cannot bypass rules.
  - **Layer 1 (Hard Blockers — HTTP 422):** Enforces Google 30/90 limits, `34 CFR § 668.71 / 668.74` & FTC § 5 prohibitions against guaranteed admission or job/salary claims (with negation awareness so *"admission is not guaranteed"* passes), and required email consent.
  - **Layer 2 (Advisory Spam Risk Score, 0–10):** SpamAssassin-style soft warnings for ALL-CAPS, repeated punctuation (`!!`), high-pressure phrases, shortened links, fake `Re:/Fwd:` subjects, missing CAN-SPAM footers (postal address + unsubscribe), and Meta personal-attribute phrasing.
- **Explainable Rejections** — Following *Gui et al. (2025)* on regulatory explanations in marketing, every blocked check cites the rule reference, field, matched snippet, and fix hint.
- **Honest Offline-First AI Abstraction** — One `CampaignGenerator` interface with two implementations: a deterministic offline template engine (required default) and an optional **Google Gemini (`gemini-2.5-flash`)** adapter with automatic fallback. Every asset and audit row records the *actual* provider used (`gemini`, `template`, or `template (fallback)`).
- **Editorial Daylight Design** — Inspired by `cofounder.co`, the UI uses a custom-painted sunlit Connected University rooftop courtyard, watercolor courtyard backdrop, serif typography (`Newsreader` + `Inter`), and frosted-glass activity cards—avoiding generic dark-mode/neon templates.

---

## Architecture Diagram

```mermaid
flowchart LR
    U["Next.js App Router UI"] --> A["API Routes (/api/campaigns/**)"]
    A --> R["Signed Cookie Auth & RBAC (401 / 403)"]
    R --> S["CampaignService (State Machine & Gates)"]
    S --> G["CampaignGenerator Interface"]
    G --> T["Template Generator (Offline Default)"]
    G --> M["Gemini API (Optional Fallback)"]
    S --> C["Compliance Engine (L0 Normalize, L1 Blockers, L2 Spam Score)"]
    S --> D["CampaignStore Interface"]
    D --> P["Neon Postgres (Drizzle ORM)"]
    D --> F["Local JSON File Store (Zero-Setup Fallback)"]
```

### Data Model
| Table / Store | Purpose |
|---|---|
| `campaigns` | Brief fields, status (`plan_ready` → `plan_approved` → `drafts_ready` → `launched`), approval & launch timestamps |
| `campaign_recommendations` | Channel options, audience, rationale, CPR, editable budget, est. registrations, selection |
| `campaign_assets` | Per-channel ad copy, landing page & form JSON, version, status, `generatorProvider`, approval metadata |
| `launch_records` | Simulated live IDs (`sim-*`), `example.edu` URLs, budgets, launch time |
| `audit_logs` | Append-only log of actor, role, action, entity, summary, details, timestamp |

---

## Setup (5 Commands or Fewer)

```bash
npm install
cp .env.example .env
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. Run tests with `npm test` (15 Vitest tests covering compliance checks, negation, obfuscation, approval gates, edit-resets-approval, double-launch `409`, RBAC `403`, and audit logging).

- **Local persistence:** Leaving `DATABASE_URL` empty uses `./data/edmo-store.json` (survives reloads with zero external setup).
- **Vercel / Postgres:** Set `DATABASE_URL` to a free Neon Postgres URL, run `npx drizzle-kit push`, and set a random `SESSION_SECRET`.
- **Optional Gemini:** Set `GENERATOR_PROVIDER=gemini`, `GEMINI_API_KEY`, and `GEMINI_MODEL=gemini-2.5-flash` in `.env` (never commit `.env`).

---

## Key Decisions & What's Next

- **Dual-mode persistence** keeps local setup effortless while persisting reliably on Vercel serverless via Neon Postgres.
- **Editing invalidates approval** on the server so unreviewed copy can never reach launch; launch also re-runs Layer 1 checks as defense-in-depth.
- **Over-budget is a soft warning** for trade-off modeling; selecting ≥ 1 channel is a hard gate. Owned channels (`Organic`, `Email`) show `$0` / `0 paid regs` for honest `budget ÷ CPR` math.
- **What I would build next:** RAG claim verification against an official university fact sheet (*Dmonte et al., 2024*), cross-asset ad-to-landing-page consistency checks, SPF/DKIM/DMARC & `RFC 8058` one-click unsubscribe verification, full multi-turn chat copilot, and university SSO.

---

## Further Documentation

- **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)** — Endpoints, auth cookies, request/response shapes, error codes, and `curl` examples.
- **[AI_USAGE.md](AI_USAGE.md)** — Transparent disclosure of AI tools used in development and runtime design.
