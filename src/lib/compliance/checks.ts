import { CHANNEL_META } from "@/lib/cpr";
import type {
  AssetContent,
  ComplianceIssue,
  ComplianceResult,
} from "@/types/domain";
import { collapseSpacedLetters, normalizeForMatching } from "./normalize";

interface ClaimRule {
  code: string;
  ruleRef: string;
  label: string;
  regex: RegExp;
  fixHint: string;
}

const PROHIBITED_CLAIM_RULES: ClaimRule[] = [
  {
    code: "PROHIBITED_ADMISSION_CLAIM",
    ruleRef: "34 CFR § 668.71",
    label: "Promises guaranteed admission or acceptance",
    regex:
      /\b(guaranteed?\s+admission|admission\s+(?:is|are)\s+guaranteed?|guaranteed?\s+acceptance|100%\s+acceptance|automatic\s+admission|assured\s+(?:spot|seat|admission)|no\s+rejection|everyone\s+gets\s+in|you\s+will\s+be\s+accepted|pre[-\s]?approved\s+admission)\b/i,
    fixHint:
      "Replace with factual language such as 'Holistic admissions review' or 'Learn how to strengthen your application.'",
  },
  {
    code: "PROHIBITED_OUTCOME_CLAIM",
    ruleRef: "34 CFR § 668.74 / FTC § 5",
    label: "Promises guaranteed employment, placement, or salary outcomes",
    regex:
      /\b(guaranteed?\s+(?:job|employment|placement|salary|income|promotion|roi|career|raise)|(?:job|employment|placement|salary)\s+(?:is|are)\s+guaranteed?|100%\s+(?:job\s+placement|employment|hired|placement)|double\s+your\s+salary|triple\s+your\s+salary|earn\s+\$?\d{2,3}[k,]?\d*\+?\s+(?:right\s+)?after\s+graduat|instant\s+promotion)\b/i,
    fixHint:
      "Focus on curriculum, skills, or career-support resources without guaranteeing jobs, promotions, or specific salaries.",
  },
];

// Look back immediately before a match to avoid false positives like
// "Admission is not guaranteed" or "Outcomes are not guaranteed."
const NEGATION_PREFIX_REGEX =
  /\b(not|no|never|cannot|can't|doesn't|does\s+not|isn't|is\s+not|aren't|are\s+not|without|no\s+promise\s+of|does\s+not\s+offer)\s+$/i;

function isNegated(text: string, matchIndex: number): boolean {
  const prefixStart = Math.max(0, matchIndex - 28);
  const prefix = text.slice(prefixStart, matchIndex);
  return NEGATION_PREFIX_REGEX.test(prefix);
}

function scanTextForClaims(
  field: string,
  rawText: string | undefined,
  errors: ComplianceIssue[]
) {
  if (!rawText || !rawText.trim()) return;

  const normalized = normalizeForMatching(rawText);
  const deSpaced = collapseSpacedLetters(rawText);

  for (const rule of PROHIBITED_CLAIM_RULES) {
    const matchNormal = rule.regex.exec(normalized);
    const targetText = matchNormal ? normalized : deSpaced;
    const match = matchNormal ?? rule.regex.exec(deSpaced);

    if (match && !isNegated(targetText, match.index)) {
      errors.push({
        code: rule.code,
        ruleRef: rule.ruleRef,
        field,
        severity: "error",
        message: `${rule.label}: found "${match[0]}".`,
        match: match[0],
        fixHint: rule.fixHint,
      });
    }
  }
}

function checkCharLimit(
  field: string,
  value: string | undefined,
  max: number | undefined,
  channelLabel: string,
  errors: ComplianceIssue[]
) {
  if (!value || !max) return;
  const len = value.length;
  if (len > max) {
    errors.push({
      code: "CHAR_LIMIT_EXCEEDED",
      ruleRef: `${channelLabel} Spec`,
      field,
      severity: "error",
      message: `${channelLabel} ${field} is ${len} characters (maximum allowed is ${max}).`,
      fixHint: `Shorten by ${len - max} character${len - max === 1 ? "" : "s"} so the full message displays without truncation.`,
    });
  }
}

export function runComplianceChecks(content: AssetContent): ComplianceResult {
  const errors: ComplianceIssue[] = [];

  if (content.kind === "ad_copy") {
    const meta = CHANNEL_META[content.channel];
    checkCharLimit("headline", content.headline, meta.limits.headline, meta.label, errors);
    checkCharLimit("description", content.description, meta.limits.description, meta.label, errors);
    checkCharLimit("primaryText", content.primaryText, meta.limits.primaryText, meta.label, errors);
    checkCharLimit("introText", content.introText, meta.limits.introText, meta.label, errors);
    checkCharLimit("subject", content.subject, meta.limits.subject, meta.label, errors);
    checkCharLimit("previewText", content.previewText, meta.limits.previewText, meta.label, errors);
    checkCharLimit("body", content.body, meta.limits.body, meta.label, errors);

    scanTextForClaims("headline", content.headline, errors);
    scanTextForClaims("description", content.description, errors);
    scanTextForClaims("primaryText", content.primaryText, errors);
    scanTextForClaims("introText", content.introText, errors);
    scanTextForClaims("subject", content.subject, errors);
    scanTextForClaims("previewText", content.previewText, errors);
    scanTextForClaims("body", content.body, errors);
    scanTextForClaims("cta", content.cta, errors);
  } else if (content.kind === "landing_page") {
    scanTextForClaims("headline", content.headline, errors);
    scanTextForClaims("subheadline", content.subheadline, errors);
    scanTextForClaims("eventSummary", content.eventSummary, errors);
    content.highlights.forEach((h, i) =>
      scanTextForClaims(`highlights[${i}]`, h, errors)
    );
    scanTextForClaims("ctaText", content.ctaText, errors);
    scanTextForClaims("disclaimer", content.disclaimer, errors);
  } else if (content.kind === "registration_form") {
    scanTextForClaims("title", content.title, errors);
    scanTextForClaims("subtitle", content.subtitle, errors);
    scanTextForClaims("submitLabel", content.submitLabel, errors);
    scanTextForClaims("privacyNote", content.privacyNote, errors);

    for (const field of content.fields) {
      if (field.enabled) {
        scanTextForClaims(`field:${field.name}`, field.label, errors);
        scanTextForClaims(`field:${field.name}.consentText`, field.consentText, errors);
      }
    }

    const activeConsentField = content.fields.find(
      (f) =>
        f.enabled &&
        (f.type === "consent" || f.name.toLowerCase().includes("consent")) &&
        Boolean((f.consentText ?? f.label).trim().length >= 8)
    );

    if (!activeConsentField) {
      errors.push({
        code: "MISSING_EMAIL_CONSENT",
        ruleRef: "Privacy / Consent Policy",
        field: "fields",
        severity: "error",
        message:
          "Registration form must include an enabled email-consent field with clear opt-in text.",
        fixHint:
          "Enable or add an Email Consent checkbox field explaining what emails the student is opting in to receive.",
      });
    }
  }

  return {
    passed: errors.length === 0,
    errors,
  };
}
