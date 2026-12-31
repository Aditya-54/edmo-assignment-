import { describe, expect, it } from "vitest";
import { runComplianceChecks } from "@/lib/compliance/checks";
import { calculateSpamScore } from "@/lib/compliance/spam-score";
import { TemplateCampaignGenerator } from "@/lib/generator/template";
import type {
  AdCopyContent,
  CampaignBriefInput,
  RegistrationFormContent,
} from "@/types/domain";

const SAMPLE_BRIEF: CampaignBriefInput = {
  eventType: "Webinar",
  program: "Online MBA",
  title: "Online MBA Executive Webinar",
  eventDateTime: "2027-01-14T18:30",
  timezone: "ET",
  audience: "Working professionals with 3-7 years of experience",
  registrationGoal: 120,
  paidBudget: 4000,
};

describe("Step 4 compliance checks (hard blockers)", () => {
  it("blocks Google Search headline exceeding 30 characters and allows exact boundary (30)", () => {
    const exact30: AdCopyContent = {
      kind: "ad_copy",
      channel: "google_search",
      headline: "a".repeat(30),
      description: "b".repeat(90),
      cta: "Register",
      displayUrl: "connected.example.edu/mba",
    };
    expect(runComplianceChecks(exact30).passed).toBe(true);

    const over31: AdCopyContent = {
      ...exact30,
      headline: "a".repeat(31),
    };
    const res = runComplianceChecks(over31);
    expect(res.passed).toBe(false);
    expect(res.errors.some((e) => e.code === "CHAR_LIMIT_EXCEEDED" && e.field === "headline")).toBe(true);
  });

  it("blocks Google Search description exceeding 90 characters", () => {
    const over91: AdCopyContent = {
      kind: "ad_copy",
      channel: "google_search",
      headline: "Online MBA Live Webinar",
      description: "d".repeat(91),
      cta: "Register",
      displayUrl: "connected.example.edu/mba",
    };
    const res = runComplianceChecks(over91);
    expect(res.passed).toBe(false);
    expect(res.errors.some((e) => e.code === "CHAR_LIMIT_EXCEEDED" && e.field === "description")).toBe(true);
  });

  it("blocks copy promising guaranteed admission", () => {
    const bad: AdCopyContent = {
      kind: "ad_copy",
      channel: "meta",
      headline: "Guaranteed admission today",
      primaryText: "Apply now for automatic admission to Connected University.",
      cta: "Apply",
      displayUrl: "connected.example.edu/mba",
    };
    const res = runComplianceChecks(bad);
    expect(res.passed).toBe(false);
    expect(res.errors.some((e) => e.code === "PROHIBITED_ADMISSION_CLAIM")).toBe(true);
  });

  it("blocks copy promising guaranteed job or salary outcomes", () => {
    const bad: AdCopyContent = {
      kind: "ad_copy",
      channel: "linkedin",
      headline: "Advance your career",
      introText: "Our program offers 100% job placement and will double your salary.",
      cta: "Learn More",
      displayUrl: "connected.example.edu/mba",
    };
    const res = runComplianceChecks(bad);
    expect(res.passed).toBe(false);
    expect(res.errors.some((e) => e.code === "PROHIBITED_OUTCOME_CLAIM")).toBe(true);
  });

  it("handles negation and avoids false positives on disclaimers", () => {
    const disclaimer: AdCopyContent = {
      kind: "ad_copy",
      channel: "linkedin",
      headline: "Holistic Admissions Review",
      introText:
        "Join our Q&A. Admission is not guaranteed and career outcomes are not guaranteed.",
      cta: "Register",
      displayUrl: "connected.example.edu/mba",
    };
    const res = runComplianceChecks(disclaimer);
    expect(res.passed).toBe(true);
  });

  it("catches obfuscated claims using zero-width characters or spaced letters", () => {
    const zeroWidth: AdCopyContent = {
      kind: "ad_copy",
      channel: "meta",
      headline: "gu\u200Baranteed ad\u200Bmission",
      primaryText: "Join our webinar on Jan 14.",
      cta: "Register",
      displayUrl: "connected.example.edu/mba",
    };
    expect(runComplianceChecks(zeroWidth).passed).toBe(false);

    const spaced: AdCopyContent = {
      kind: "ad_copy",
      channel: "meta",
      headline: "Join Connected University",
      primaryText: "g u a r a n t e e d  j o b after graduating",
      cta: "Register",
      displayUrl: "connected.example.edu/mba",
    };
    expect(runComplianceChecks(spaced).passed).toBe(false);
  });

  it("blocks registration form approval when email-consent field is missing or disabled", () => {
    const formNoConsent: RegistrationFormContent = {
      kind: "registration_form",
      title: "Register for Webinar",
      subtitle: "Reserve your seat.",
      submitLabel: "Submit",
      fields: [
        {
          id: "f1",
          name: "email",
          label: "Email",
          type: "email",
          required: true,
          enabled: true,
        },
        {
          id: "f2",
          name: "email_consent",
          label: "Email Consent",
          type: "consent",
          required: false,
          enabled: false,
          consentText: "Yes, email me event reminders and updates.",
        },
      ],
      privacyNote: "Contact admissions@example.edu",
    };
    const res = runComplianceChecks(formNoConsent);
    expect(res.passed).toBe(false);
    expect(res.errors.some((e) => e.code === "MISSING_EMAIL_CONSENT")).toBe(true);

    const enabledForm: RegistrationFormContent = {
      ...formNoConsent,
      fields: formNoConsent.fields.map((f) => ({ ...f, enabled: true })),
    };
    expect(runComplianceChecks(enabledForm).passed).toBe(true);
  });
});

describe("Layer 2 spam risk scorer & offline template generator", () => {
  it("flags high-risk spam signals (ALL-CAPS, !!, fake Re:, short links, Meta personal attributes)", () => {
    const spammyEmail: AdCopyContent = {
      kind: "ad_copy",
      channel: "email_nurture",
      headline: "Re: URGENT LIMITED TIME!!",
      subject: "Re: URGENT LIMITED TIME!!",
      previewText: "Act now",
      body: "Click here at bit.ly/offer — risk-free opportunity!!",
      cta: "Register",
      displayUrl: "connected.example.edu",
    };
    const score = calculateSpamScore(spammyEmail);
    expect(score.level).toBe("high");
    expect(score.score).toBeGreaterThanOrEqual(5);
    expect(score.warnings.some((w) => w.ruleId === "SUBJECT_DECEPTIVE_PREFIX")).toBe(true);
    expect(score.warnings.some((w) => w.ruleId === "CAN_SPAM_UNSUBSCRIBE_MISSING")).toBe(true);

    const metaPersonal: AdCopyContent = {
      kind: "ad_copy",
      channel: "meta",
      headline: "Career info session",
      primaryText: "Are you struggling with debt? Join our free webinar.",
      cta: "Learn More",
      displayUrl: "connected.example.edu",
    };
    const metaScore = calculateSpamScore(metaPersonal);
    expect(metaScore.warnings.some((w) => w.ruleId === "META_PERSONAL_ATTRIBUTES")).toBe(true);
  });

  it("offline TemplateCampaignGenerator produces 4-6 options and compliant drafts by default", async () => {
    const generator = new TemplateCampaignGenerator();
    const recs = await generator.generateRecommendations(SAMPLE_BRIEF);
    expect(recs.length).toBeGreaterThanOrEqual(4);
    expect(recs.length).toBeLessThanOrEqual(6);

    for (const rec of recs) {
      const ad = await generator.generateAssetDraft({
        brief: SAMPLE_BRIEF,
        assetType: "ad_copy",
        channel: rec.channel,
      });
      expect(runComplianceChecks(ad).passed).toBe(true);
      expect(calculateSpamScore(ad).level).toBe("low");
    }

    const lp = await generator.generateAssetDraft({
      brief: SAMPLE_BRIEF,
      assetType: "landing_page",
    });
    const form = await generator.generateAssetDraft({
      brief: SAMPLE_BRIEF,
      assetType: "registration_form",
    });
    expect(runComplianceChecks(lp).passed).toBe(true);
    expect(runComplianceChecks(form).passed).toBe(true);
  });
});
