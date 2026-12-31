# EDMO 360 Campaign Planner

Plan admissions campaigns with AI-assisted drafts and human approval.

**Live demo:** [edmo-assignment-alpha.vercel.app](https://edmo-assignment-alpha.vercel.app/)

EDMO 360 turns an event brief into a channel plan, budgets, ad copy, a landing page and a registration form. Nothing launches until every asset passes compliance checks and is approved.

Built for Connected University, a fictional institution. Launches are simulated.

## What makes it different

- **Layered guardrails.** Text is normalised first, so spaced-out claims like `g u a r a n t e e d` are still caught. Hard rules block approval, and a 0–10 spam score only warns.
- **Explained rejections.** Each blocked check names the rule, field, matched text and how to fix it. Admission and job claim rules draw on `34 CFR Part 668` and FTC guidance.
- **Works offline.** Templates are the default, Gemini is optional with automatic fallback, and each asset records which one produced it.
- **Its own look.** A sunlit editorial design inspired by `cofounder.co`, instead of the usual dark, neon AI style.

## Features

- **Brief to plan.** Get 4–6 recommended channels with editable budgets and estimated registrations.
- **Drafts with previews.** Edit, regenerate and approve each asset next to a platform-style preview.
- **Compliance checks.** Character limits, prohibited admission or job claims and missing email consent block approval. Spam-like wording raises a warning.
- **Approval gates.** Editing an asset resets its approval, and a launched campaign is locked.
- **Roles and audit trail.** Access is enforced on the server, and key actions are logged.

## Quick start

```bash
npm install
cp .env.example .env
npm run db:seed
npm run dev
```

Then open http://localhost:3000. No database or API key is needed.

### Demo users

| Email | Role | Access |
|---|---|---|
| `maya.patel@example.edu` | `marketing` | Full |
| `jordan.lee@example.edu` | `admissions_advisor` | Blocked (`403`) |

## Configuration

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. If empty, data is saved to `./data/edmo-store.json`. |
| `SESSION_SECRET` | Signs session cookies. Set a random value when deploying. |
| `GENERATOR_PROVIDER` | Set to `gemini` to use Gemini. The default is offline templates. |
| `GEMINI_API_KEY` | Required only for Gemini. |
| `GEMINI_MODEL` | For example, `gemini-2.5-flash`. |

To deploy on Vercel, use a Neon Postgres database, set the variables above and run `npx drizzle-kit push`.

## Architecture

```mermaid
flowchart LR
    UI[Next.js UI] --> API[API routes]
    API --> Auth[Auth and roles]
    Auth --> Service[CampaignService]
    Service --> Generator[Generator: template or Gemini]
    Service --> Compliance[Compliance checks]
    Service --> Store[Store: Postgres or JSON file]
```

## Testing

```bash
npm test
```

The Vitest suite covers compliance rules, approval gates, role access, double-launch prevention and audit logging.

## Roadmap

- Verify claims against an official university fact sheet
- Check that ads and landing pages say the same thing
- Verify email authentication and one-click unsubscribe
- Add university single sign-on

## Documentation

- [API reference](API_DOCUMENTATION.md)
- [AI usage disclosure](AI_USAGE.md)
