import type { AssetContent, SpamScoreResult, SpamWarning } from "@/types/domain";
import { normalizeForMatching } from "./normalize";

const ALLOWED_ACRONYMS = new Set([
  "MBA", "MSN", "BSN", "STEM", "USA", "ROI", "FAQ", "RSVP", "GMAT", "GRE",
  "GPA", "URL", "PDF", "CRM", "SQL", "AWS", "API", "EST", "EDT", "PST",
  "PDT", "CST", "CDT", "MST", "MDT", "ET", "CT", "MT", "PT", "LIVE", "ONLINE",
  "DATA", "OPEN", "INFO", "RSVP", "FREE", "CARE",
]);

const SPAM_TRIGGER_PHRASES = [
  "act now",
  "limited time",
  "last chance",
  "risk-free",
  "100% free",
  "secret formula",
  "click here",
  "urgent",
  "no obligation",
  "instant approval",
  "winner",
  "buy now",
];

const URL_SHORTENER_REGEX = /\b(?:https?:\/\/)?(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|ow\.ly)\/\S*/i;
const PHONE_IN_TEXT_REGEX = /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/;
const REPEATED_PUNCT_REGEX = /!{2,}|\?{2,}|!\?|\?!/;
const FAKE_REPLY_PREFIX_REGEX = /^\s*(re|fwd)\s*:/i;
const META_PERSONAL_ATTR_REGEX =
  /\b(are\s+you|you|your)\b[^.?!]{0,40}\b(struggling|debt|unemployed|rejected|failed|broke|stuck\s+in\s+a\s+dead[-\s]?end)\b/i;

function scanCommonField(
  field: string,
  text: string | undefined,
  warnings: SpamWarning[],
  triggerTracker: { pointsAdded: number }
) {
  if (!text) return;
  const clean = normalizeForMatching(text);

  const words = clean.match(/\b[A-Z]{4,}\b/g) ?? [];
  const shouted = words.filter((w) => !ALLOWED_ACRONYMS.has(w));
  if (shouted.length > 0) {
    warnings.push({
      ruleId: "EXCESSIVE_CAPS",
      field,
      points: 1.5,
      message: `All-caps phrasing ("${shouted[0]}") triggers editorial rejections and spam filters.`,
      match: shouted[0],
      fixHint: "Use standard sentence or title casing.",
    });
  }

  const punctMatch = REPEATED_PUNCT_REGEX.exec(clean);
  if (punctMatch) {
    warnings.push({
      ruleId: "REPEATED_PUNCTUATION",
      field,
      points: 1.5,
      message: `Repeated punctuation ("${punctMatch[0]}") violates Google editorial standards and raises spam score.`,
      match: punctMatch[0],
      fixHint: "Use a single punctuation mark or remove exclamation marks.",
    });
  }

  const shortMatch = URL_SHORTENER_REGEX.exec(clean);
  if (shortMatch) {
    warnings.push({
      ruleId: "URL_SHORTENER",
      field,
      points: 1.5,
      message: `Shortened URL ("${shortMatch[0]}") reduces inbox trust and triggers SpamAssassin rules.`,
      match: shortMatch[0],
      fixHint: "Use a direct university domain URL (e.g., connected.example.edu/events).",
    });
  }

  const lower = clean.toLowerCase();
  for (const phrase of SPAM_TRIGGER_PHRASES) {
    if (triggerTracker.pointsAdded >= 3) break;
    if (lower.includes(phrase)) {
      triggerTracker.pointsAdded += 1;
      warnings.push({
        ruleId: "SPAM_TRIGGER_PHRASE",
        field,
        points: 1.0,
        message: `High-pressure marketing phrase ("${phrase}") can increase spam placement.`,
        match: phrase,
        fixHint: "Swap for calm, informative wording (e.g., 'Register before Jan 14').",
      });
    }
  }
}

export function calculateSpamScore(content: AssetContent): SpamScoreResult {
  const warnings: SpamWarning[] = [];
  const triggerTracker = { pointsAdded: 0 };

  if (content.kind === "ad_copy") {
    scanCommonField("headline", content.headline, warnings, triggerTracker);
    scanCommonField("description", content.description, warnings, triggerTracker);
    scanCommonField("primaryText", content.primaryText, warnings, triggerTracker);
    scanCommonField("introText", content.introText, warnings, triggerTracker);
    scanCommonField("subject", content.subject, warnings, triggerTracker);
    scanCommonField("previewText", content.previewText, warnings, triggerTracker);
    scanCommonField("body", content.body, warnings, triggerTracker);

    if (content.channel === "google_search") {
      const combined = `${content.headline} ${content.description ?? ""}`;
      const phoneMatch = PHONE_IN_TEXT_REGEX.exec(combined);
      if (phoneMatch) {
        warnings.push({
          ruleId: "PHONE_IN_AD_COPY",
          field: "description",
          points: 1.5,
          message: "Google Search restricts phone numbers placed directly in headline/description text.",
          match: phoneMatch[0],
          fixHint: "Remove the phone number and use call assets/extensions instead.",
        });
      }
    }

    if (content.channel === "meta") {
      const combined = `${content.headline} ${content.primaryText ?? ""}`;
      const metaMatch = META_PERSONAL_ATTR_REGEX.exec(combined);
      if (metaMatch) {
        warnings.push({
          ruleId: "META_PERSONAL_ATTRIBUTES",
          field: "primaryText",
          points: 1.5,
          message: `Direct second-person phrasing ("${metaMatch[0]}") risks Meta Personal Attributes disapproval.`,
          match: metaMatch[0],
          fixHint: "Reframe around program benefits instead of calling out a viewer's personal struggles.",
        });
      }
    }

    if (content.channel === "email_nurture") {
      if (content.subject && FAKE_REPLY_PREFIX_REGEX.test(content.subject)) {
        warnings.push({
          ruleId: "SUBJECT_DECEPTIVE_PREFIX",
          field: "subject",
          points: 2.5,
          message: "Subject line starts with 'Re:' or 'Fwd:', which reads as deceptive under CAN-SPAM.",
          match: content.subject.slice(0, 6),
          fixHint: "Remove fake thread prefixes so the subject accurately describes the event invite.",
        });
      }

      const bodyLower = (content.body ?? "").toLowerCase();
      if (!bodyLower.includes("unsubscribe") && !bodyLower.includes("opt out")) {
        warnings.push({
          ruleId: "CAN_SPAM_UNSUBSCRIBE_MISSING",
          field: "body",
          points: 2.0,
          message: "Email body lacks a visible unsubscribe/opt-out link reference (CAN-SPAM).",
          fixHint: "Include an unsubscribe link line in the email footer.",
        });
      }

      const hasPostalAddress =
        /\b\d{2,5}\s+[a-z0-9\s]+(?:way|st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane)\b/i.test(
          content.body ?? ""
        );
      if (!hasPostalAddress) {
        warnings.push({
          ruleId: "CAN_SPAM_ADDRESS_MISSING",
          field: "body",
          points: 1.5,
          message: "Email footer lacks a physical postal address (required by FTC CAN-SPAM).",
          fixHint: "Add a footer like 'Connected University, 100 Campus Way, Example City, ST 00000'.",
        });
      }
    }
  } else if (content.kind === "landing_page") {
    scanCommonField("headline", content.headline, warnings, triggerTracker);
    scanCommonField("subheadline", content.subheadline, warnings, triggerTracker);
    scanCommonField("eventSummary", content.eventSummary, warnings, triggerTracker);
    content.highlights.forEach((h, i) =>
      scanCommonField(`highlights[${i}]`, h, warnings, triggerTracker)
    );
  } else if (content.kind === "registration_form") {
    scanCommonField("title", content.title, warnings, triggerTracker);
    scanCommonField("subtitle", content.subtitle, warnings, triggerTracker);
  }

  const rawScore = warnings.reduce((sum, w) => sum + w.points, 0);
  const score = Math.min(10, Math.round(rawScore * 10) / 10);

  let level: SpamScoreResult["level"] = "low";
  if (score >= 5) level = "high";
  else if (score >= 2) level = "medium";

  return { score, level, warnings };
}
