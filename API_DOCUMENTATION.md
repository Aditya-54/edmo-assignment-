# API Documentation — EDMO 360 Campaign Planner

All planner endpoints are served under `/api` and enforce **server-side authentication, role-based access control, state-machine gates, and compliance checks**.

---

## Authentication & Authorization

Sessions use an **HMAC-SHA256 signed HTTP-only cookie** named `edmo360_session`.

| Role | Seeded Demo Account | Access |
|---|---|---|
| `marketing` | `maya.patel@example.edu` | Full access to all `/api/campaigns/**` endpoints |
| `admissions_advisor` | `jordan.lee@example.edu` | Blocked from all `/api/campaigns/**` endpoints (`403 Forbidden`) |

### Common Auth Error Responses
- **`401 Unauthorized`** (`UNAUTHENTICATED`): Missing, expired, or tampered session cookie.
- **`403 Forbidden`** (`FORBIDDEN_ROLE`): Signed in as `admissions_advisor`.

```json
{
  "error": "Access denied. Admissions Advisors cannot access the Campaign Planner.",
  "code": "FORBIDDEN_ROLE",
  "role": "admissions_advisor"
}
```

---

## Auth Endpoints

### `POST /api/auth/login`
Signs in as one of the fictional demo users and sets the `edmo360_session` HTTP-only cookie.

**Request Body**
```json
{ "email": "maya.patel@example.edu" }
```

**Response `200 OK`**
```json
{
  "user": {
    "id": "usr_maya_marketing",
    "email": "maya.patel@example.edu",
    "name": "Maya Patel",
    "role": "marketing",
    "title": "Director of Enrollment Marketing"
  }
}
```
Errors: `400` invalid email format, `401` unknown demo account.

### `POST /api/auth/logout`
Clears the session cookie. Returns `{ "ok": true }`.

### `GET /api/auth/me`
Returns the current signed-in user (or `null`) and the list of available demo accounts.

---

## Campaign Endpoints (`marketing` role required)

### `GET /api/campaigns`
Lists all campaigns sorted by most recently updated.

**Response `200 OK`**
```json
{
  "campaigns": [
    {
      "id": "cmp_mba_webinar_seed",
      "eventType": "Webinar",
      "program": "Online MBA",
      "title": "Online MBA Executive Webinar",
      "eventDateTime": "2027-01-14T18:30",
      "timezone": "ET",
      "audience": "Working professionals with 3–7 years of experience",
      "registrationGoal": 110,
      "paidBudget": 4000,
      "status": "plan_ready",
      "planApprovedAt": null,
      "launchedAt": null
    }
  ]
}
```

### `POST /api/campaigns`
Creates a new event brief and generates 4–6 channel recommendations via the configured `CampaignGenerator` (`template` offline default or optional `gemini`).

**Request Body**
```json
{
  "eventType": "Webinar",
  "program": "MS in Data Science",
  "title": "MS in Data Science Live Info Webinar",
  "eventDateTime": "2027-02-10T18:00",
  "timezone": "ET",
  "audience": "Career switchers and early-career analysts",
  "registrationGoal": 90,
  "paidBudget": 3500
}
```
Allowed `eventType`: `"Webinar" | "Open House" | "Info Session" | "Campus Tour" | "Application Workshop"`.
Allowed `timezone`: `"ET" | "CT" | "MT" | "PT"`.

**Response `201 Created`** — `{ "campaign": CampaignDetail }` (includes `recommendations`, `assets: []`, `launchRecords: []`, `auditLogs`).
Errors: `400` validation error (`VALIDATION_ERROR`), `401`, `403`.

---

### `GET /api/campaigns/:id`
Returns full `CampaignDetail` including recommendations, assets, launch records, and audit logs.
Errors: `401`, `403`, `404` (`NOT_FOUND`).

---

### `PATCH /api/campaigns/:id/recommendations`
Updates channel selection and editable paid budgets. Recomputes `estimatedRegistrations = floor(budget ÷ CPR)` on the server (non-paid channels stay `$0` / `0 paid regs`). Writes `plan.edited` audit entry.

**Request Body**
```json
{
  "recommendations": [
    { "id": "rec_abc123", "selected": true, "budget": 1200 },
    { "id": "rec_def456", "selected": false, "budget": 0 }
  ]
}
```
**Response `200 OK`** — `{ "campaign": CampaignDetail }`
Errors: `400`, `401`, `403`, `404`, `409` (`CAMPAIGN_LAUNCHED`).

---

### `POST /api/campaigns/:id/plan/approve`
Approves the campaign plan if at least **1** channel is selected. Writes `plan.approved` audit entry.

**Response `200 OK`** — `{ "campaign": CampaignDetail }`
Errors: `401`, `403`, `404`, `409` (`CAMPAIGN_LAUNCHED`), `422` (`NO_CHANNELS_SELECTED`).

---

### `POST /api/campaigns/:id/assets/generate`
Generates drafts for all selected channels (ad copy per channel + 1 landing page + 1 registration form). **Blocked until the plan is approved.** Writes `assets.generated` audit entry.

**Response `200 OK`** — `{ "campaign": CampaignDetail }`
Errors: `401`, `403`, `404`, `409` (`PLAN_NOT_APPROVED` | `CAMPAIGN_LAUNCHED`), `422` (`NO_CHANNELS_SELECTED`).

---

### `PATCH /api/campaigns/:id/assets/:assetId`
Edits an asset's content. **Always resets status from `approved` back to `draft` on the server** and increments `version`, preventing unreviewed edits from reaching launch. Writes `asset.edited` audit entry.

**Request Body**
```json
{
  "content": {
    "kind": "ad_copy",
    "channel": "google_search",
    "headline": "Online MBA Live Webinar",
    "description": "Join Connected University on Jan 14 for a live Online MBA Q&A. Register online.",
    "cta": "Register Now",
    "displayUrl": "connected.example.edu/online-mba-webinar"
  }
}
```
Valid `content.kind`: `"ad_copy"`, `"landing_page"`, `"registration_form"`.

**Response `200 OK`** — `{ "campaign": CampaignDetail }`
Errors: `400` (`VALIDATION_ERROR` | `ASSET_KIND_MISMATCH`), `401`, `403`, `404`, `409` (`CAMPAIGN_LAUNCHED`).

---

### `POST /api/campaigns/:id/assets/:assetId/regenerate`
Re-runs the active `CampaignGenerator` for a single asset using a new variant seed. Resets status to `draft`, increments `version`, and logs `asset.regenerated`.

**Response `200 OK`** — `{ "campaign": CampaignDetail }`
Errors: `401`, `403`, `404`, `409` (`CAMPAIGN_LAUNCHED`).

---

### `POST /api/campaigns/:id/assets/:assetId/approve`
Runs **Step 4 compliance checks** (Layer 0 normalization + Layer 1 hard blockers) on the persisted asset content. Approves the asset only if all checks pass and logs `asset.approved`. If blocked, logs `asset.approval_blocked` and returns **`422 Unprocessable Entity`**.

**Error Response `422 Unprocessable Entity`**
```json
{
  "error": "Approval blocked: Google Search headline is 34 characters (maximum allowed is 30).",
  "code": "COMPLIANCE_CHECK_FAILED",
  "errors": [
    {
      "code": "CHAR_LIMIT_EXCEEDED",
      "ruleRef": "Google Search Spec",
      "field": "headline",
      "severity": "error",
      "message": "Google Search headline is 34 characters (maximum allowed is 30).",
      "fixHint": "Shorten by 4 characters so the full message displays without truncation."
    }
  ],
  "spam": {
    "score": 3.0,
    "level": "medium",
    "warnings": []
  }
}
```

#### Hard Blocker Error Codes (Layer 1)
| Code | Rule Reference | Trigger |
|---|---|---|
| `CHAR_LIMIT_EXCEEDED` | Channel spec | Google headline `> 30` or description `> 90` (plus Meta, LinkedIn, Retargeting, Organic, Email limits) |
| `PROHIBITED_ADMISSION_CLAIM` | `34 CFR § 668.71` | Promises guaranteed/automatic admission or acceptance (negation-aware: *"not guaranteed"* passes) |
| `PROHIBITED_OUTCOME_CLAIM` | `34 CFR § 668.74` / FTC § 5 | Promises guaranteed jobs, placement, promotions, or salary outcomes |
| `MISSING_EMAIL_CONSENT` | Privacy / Consent Policy | Registration form lacks an enabled email-consent field with clear opt-in text |

---

### `POST /api/campaigns/:id/launch`
Executes a **simulated launch**. Strictly enforces on the server:
1. Campaign is not already launched (`409 ALREADY_LAUNCHED`).
2. Plan is approved (`409 PLAN_NOT_APPROVED`).
3. Assets exist (`409 NO_ASSETS`).
4. Every single asset is `approved` (`409 UNAPPROVED_ASSETS`).
5. Defense-in-depth: re-runs Step 4 compliance checks on every asset (`422 COMPLIANCE_CHECK_FAILED`).

Creates mock `launch_records` (`sim-*` IDs and `https://*.example.edu/...` URLs), marks campaign `launched`, and logs `campaign.launched`.

**Response `200 OK`** — `{ "campaign": CampaignDetail }`

---

### `GET /api/campaigns/:id/audit`
Returns all audit log entries for the campaign sorted newest-first.

**Response `200 OK`**
```json
{
  "auditLogs": [
    {
      "id": "aud_123456",
      "campaignId": "cmp_mba_webinar_seed",
      "actorName": "Maya Patel",
      "actorEmail": "maya.patel@example.edu",
      "actorRole": "marketing",
      "action": "asset.approved",
      "entityType": "asset",
      "entityId": "ast_987654",
      "summary": "Approved \"Google Search Ad Copy\" (v1) · Spam risk: low (0/10)",
      "details": {},
      "createdAt": "2026-12-31T15:00:00.000Z"
    }
  ]
}
```

---

## Storage & Runtime Notes

- **Database:** Uses **Neon Postgres** (Drizzle ORM) when `DATABASE_URL` is configured, and falls back to `./data/edmo-store.json` locally when unset.
- **Generator:** Uses `TemplateCampaignGenerator` offline by default; when `GENERATOR_PROVIDER=gemini` and `GEMINI_API_KEY` are set, calls `gemini-2.5-flash` in parallel with an 8-second timeout and falls back automatically to `template (fallback)`. Each asset records the actual `generatorProvider` used.

## Quick `curl` Verification (Role Check Example)

```bash
# 1. Sign in as Admissions Advisor
curl -c advisor.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jordan.lee@example.edu"}'

# 2. Verify server blocks access with HTTP 403
curl -i -b advisor.txt http://localhost:3000/api/campaigns
```
