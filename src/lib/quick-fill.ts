import type { CampaignBriefInput, EventType } from "@/types/domain";

const EVENT_TYPE_MAP: Array<{ pattern: RegExp; type: EventType }> = [
  { pattern: /\bwebinar\b/i, type: "Webinar" },
  { pattern: /\bopen\s+house\b/i, type: "Open House" },
  { pattern: /\binfo\s+session\b/i, type: "Info Session" },
  { pattern: /\bcampus\s+tour\b/i, type: "Campus Tour" },
  { pattern: /\bworkshop\b/i, type: "Application Workshop" },
];

const MONTHS: Record<string, string> = {
  jan: "01", january: "01",
  feb: "02", february: "02",
  mar: "03", march: "03",
  apr: "04", april: "04",
  may: "05",
  jun: "06", june: "06",
  jul: "07", july: "07",
  aug: "08", august: "08",
  sep: "09", sept: "09", september: "09",
  oct: "10", october: "10",
  nov: "11", november: "11",
  dec: "12", december: "12",
};

export function parseBriefSentence(sentence: string): Partial<CampaignBriefInput> {
  const result: Partial<CampaignBriefInput> = {};
  const trimmed = sentence.trim();
  if (!trimmed) return result;

  for (const entry of EVENT_TYPE_MAP) {
    if (entry.pattern.test(trimmed)) {
      result.eventType = entry.type;
      break;
    }
  }

  const budgetMatch =
    /\$\s?([\d,]+(?:\.\d{1,2})?)/.exec(trimmed) ??
    /\bwith\s+([\d,]+)\s*(?:usd|dollars|budget)?\b/i.exec(trimmed);
  if (budgetMatch) {
    const numeric = Number(budgetMatch[1].replace(/,/g, ""));
    if (!Number.isNaN(numeric) && numeric >= 0) {
      result.paidBudget = Math.round(numeric);
    }
  }

  const goalMatch =
    /\b(?:goal|target)\s*(?:of|:)?\s*(\d+)\b/i.exec(trimmed) ??
    /\b(\d+)\s*(?:registrations?|regs|attendees?|sign-?ups?)\b/i.exec(trimmed);
  if (goalMatch) {
    const goal = Number(goalMatch[1]);
    if (!Number.isNaN(goal) && goal > 0) {
      result.registrationGoal = goal;
    }
  }

  const programMatch =
    /\bfor\s+(?:the\s+)?([A-Za-z0-9&\s.-]+?)(?=\s+(?:on|with|targeting|goal|\$|\d+\s*(?:registrations?|regs|attendees?))|$)/i.exec(
      trimmed
    );
  if (programMatch) {
    const program = programMatch[1].trim();
    if (program.length >= 2 && program.length <= 60) {
      result.program = program;
    }
  }

  const dateMatch =
    /\bon\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?/i.exec(
      trimmed
    );
  if (dateMatch) {
    const month = MONTHS[dateMatch[1].toLowerCase()];
    const day = dateMatch[2].padStart(2, "0");
    const year = dateMatch[3] ?? String(new Date().getFullYear() + 1);
    result.eventDateTime = `${year}-${month}-${day}T18:30`;
    result.timezone = "ET";
  }

  if (result.program && result.eventType) {
    result.title = `${result.program} ${result.eventType}`;
  }

  return result;
}
