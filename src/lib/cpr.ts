import type { ChannelKey } from "@/types/domain";

export interface ChannelMeta {
  key: ChannelKey;
  label: string;
  shortLabel: string;
  isPaid: boolean;
  defaultCpr: number;
  benchmarkNote: string;
  defaultBudgetShare: number;
  limits: {
    headline?: number;
    description?: number;
    primaryText?: number;
    introText?: number;
    subject?: number;
    previewText?: number;
    body?: number;
  };
}

export const CHANNEL_META: Record<ChannelKey, ChannelMeta> = {
  google_search: {
    key: "google_search",
    label: "Google Search",
    shortLabel: "Google",
    isPaid: true,
    defaultCpr: 38,
    benchmarkNote: "High-intent prospective students actively searching programs ($38 est. CPR).",
    defaultBudgetShare: 0.3,
    limits: {
      headline: 30,
      description: 90,
    },
  },
  meta: {
    key: "meta",
    label: "Meta (Facebook & Instagram)",
    shortLabel: "Meta",
    isPaid: true,
    defaultCpr: 28,
    benchmarkNote: "Broad awareness and mobile event sign-ups ($28 est. CPR).",
    defaultBudgetShare: 0.25,
    limits: {
      headline: 40,
      primaryText: 125,
    },
  },
  linkedin: {
    key: "linkedin",
    label: "LinkedIn",
    shortLabel: "LinkedIn",
    isPaid: true,
    defaultCpr: 55,
    benchmarkNote: "Higher CPR, strongest job-title targeting for working professionals ($55 est. CPR).",
    defaultBudgetShare: 0.3,
    limits: {
      headline: 70,
      introText: 150,
    },
  },
  retargeting: {
    key: "retargeting",
    label: "Retargeting Display",
    shortLabel: "Retargeting",
    isPaid: true,
    defaultCpr: 18,
    benchmarkNote: "Warm visitors who viewed program pages without registering ($18 est. CPR).",
    defaultBudgetShare: 0.15,
    limits: {
      headline: 40,
      description: 90,
    },
  },
  organic_social: {
    key: "organic_social",
    label: "Organic Social",
    shortLabel: "Organic",
    isPaid: false,
    defaultCpr: 0,
    benchmarkNote: "Owned university channels ($0 paid spend; 0 paid regs in budget ÷ CPR math).",
    defaultBudgetShare: 0,
    limits: {
      primaryText: 280,
    },
  },
  email_nurture: {
    key: "email_nurture",
    label: "Email Nurture",
    shortLabel: "Email",
    isPaid: false,
    defaultCpr: 0,
    benchmarkNote: "Existing CRM inquiry pool ($0 paid spend; 0 paid regs in budget ÷ CPR math).",
    defaultBudgetShare: 0,
    limits: {
      subject: 60,
      previewText: 90,
      body: 1600,
    },
  },
};

export function calculateEstimatedRegistrations(
  budget: number,
  costPerRegistration: number,
  isPaid: boolean
): number {
  if (!isPaid || costPerRegistration <= 0 || budget <= 0) {
    return 0;
  }
  return Math.floor(budget / costPerRegistration);
}

export function allocatePaidBudget(
  totalBudget: number,
  channels: ChannelKey[]
): Record<ChannelKey, number> {
  const paidKeys = channels.filter((c) => CHANNEL_META[c].isPaid);
  const totalShare = paidKeys.reduce(
    (sum, c) => sum + CHANNEL_META[c].defaultBudgetShare,
    0
  );

  const allocation: Record<ChannelKey, number> = {
    google_search: 0,
    meta: 0,
    linkedin: 0,
    retargeting: 0,
    organic_social: 0,
    email_nurture: 0,
  };

  if (totalBudget <= 0 || totalShare <= 0) return allocation;

  let assigned = 0;
  paidKeys.forEach((key, idx) => {
    if (idx === paidKeys.length - 1) {
      allocation[key] = Math.max(0, Math.round(totalBudget - assigned));
    } else {
      const share = CHANNEL_META[key].defaultBudgetShare / totalShare;
      const rounded = Math.round((totalBudget * share) / 50) * 50;
      allocation[key] = Math.max(0, rounded);
      assigned += allocation[key];
    }
  });

  return allocation;
}
