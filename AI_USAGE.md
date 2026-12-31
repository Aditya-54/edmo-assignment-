# AI Usage Disclosure

How AI was used while building the **EDMO 360 Campaign Planner** assignment.

## Summary
I set the direction: scope, tech stack, API design, UI inspiration and the backend
decisions. I used **AI ASSISTANT** for research, documentation as the work progressed,
code scaffolding, tests and frontend edge cases. I reviewed and verified the result.

## Who did what
| Area | My work | AI assistance |
|---|---|---|
| Planning | Scope, priorities, free-only stack | Milestones, edge cases, test plan |
| API and backend | API design, implementation decisions, checking server-side rules | Scaffolded routes, schema, auth and `CampaignService` |
| Compliance | Chose the two-tier guardrail design | Researched regulations, ad policies and spam literature |
| UI | Chose the `cofounder.co` inspiration, reviewed structure and copy | Scaffolded components, generated the hero image, helped with edge cases |
| Testing | Ran and verified tests, typecheck, seed and build | Drafted 15 Vitest tests, helped fix failures |
| Docs | Decided what to publish | Wrote documentation alongside development |

## Decision log (summarised, not a verbatim transcript)
1. **Scope.** I prioritised core requirements on a free-only stack. AI broke them into milestones.
2. **Guardrails.** AI researched the rules. I chose hard blockers plus soft spam warnings
   over building ML infrastructure in a 2-day sprint.
3. **UI.** I chose a sunlit editorial direction inspired by `cofounder.co`. AI scaffolded it.
4. **Server rules.** I verified RBAC (401/403), compliance checks (422), approval gates (409),
   approval reset on edit and double-launch prevention.
5. **Edge cases.** AI helped fix spaced-letter normalisation and TypeScript narrowing.