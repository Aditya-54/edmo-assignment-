import {
  allocatePaidBudget,
  calculateEstimatedRegistrations,
  CHANNEL_META,
} from "@/lib/cpr";
import type {
  AssetContent,
  CampaignBriefInput,
  ChannelKey,
} from "@/types/domain";
import type {
  CampaignGenerator,
  GenerateAssetInput,
  GeneratedRecommendation,
} from "./types";

function fitToLimit(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max);
  const lastSpace = sliced.lastIndexOf(" ");
  if (lastSpace >= Math.floor(max * 0.6)) {
    return sliced.slice(0, lastSpace).trim();
  }
  return sliced.trim();
}

function compactProgram(program: string, max: number): string {
  const trimmed = program.trim();
  if (trimmed.length <= max) return trimmed;
  return trimmed
    .replace(/\bMaster of Science in\b/i, "MS")
    .replace(/\bMaster of Business Administration\b/i, "MBA")
    .replace(/\bBachelor of Science in\b/i, "BS")
    .replace(/\bComputer Science\b/i, "CS")
    .replace(/\bData Science\b/i, "Data Sci")
    .slice(0, max)
    .trim();
}

function formatReadableDate(iso: string, tz: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return `${iso} ${tz}`;
  const datePart = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${datePart} at ${timePart} ${tz}`;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
}

export class TemplateCampaignGenerator implements CampaignGenerator {
  readonly providerName = "template" as const;

  async generateRecommendations(
    brief: CampaignBriefInput
  ): Promise<GeneratedRecommendation[]> {
    const channels: ChannelKey[] =
      brief.paidBudget > 0
        ? [
            "google_search",
            "meta",
            "linkedin",
            "retargeting",
            "organic_social",
            "email_nurture",
          ]
        : ["organic_social", "email_nurture", "google_search", "meta"];

    const allocation = allocatePaidBudget(brief.paidBudget, channels);

    const rationales: Record<ChannelKey, string> = {
      google_search: `Captures prospective students actively searching "${brief.program}" programs and live ${brief.eventType.toLowerCase()} details.`,
      meta: `Builds awareness with mobile-friendly event cards tailored to ${brief.audience} considering Connected University.`,
      linkedin: `Reaches career-focused professionals matching your target audience for the ${brief.program} cohort.`,
      retargeting: `Brings back visitors who read the ${brief.program} overview page without completing registration.`,
      organic_social: `Shares campus voice and faculty highlights across Connected University's owned social feeds at $0 paid spend.`,
      email_nurture: `Invites warm CRM inquiries who previously asked about ${brief.program} updates at $0 paid media spend.`,
    };

    const audiences: Record<ChannelKey, string> = {
      google_search: `High-intent searchers looking for ${brief.program} programs`,
      meta: `${brief.audience} (interest & lookalike segments)`,
      linkedin: `${brief.audience} by job title, seniority, and industry`,
      retargeting: `Website visitors from the past 30 days who viewed ${brief.program}`,
      organic_social: `Connected University followers, alumni networks, and prospective students`,
      email_nurture: `Warm inquiry list from the past 12 months (opted-in contacts)`,
    };

    return channels.map((channel, index) => {
      const meta = CHANNEL_META[channel];
      const budget = allocation[channel];
      const selected =
        brief.paidBudget > 0
          ? meta.isPaid || channel === "email_nurture"
          : !meta.isPaid;

      return {
        channel,
        label: meta.label,
        audience: audiences[channel],
        rationale: rationales[channel],
        isPaid: meta.isPaid,
        costPerRegistration: meta.defaultCpr,
        budget,
        estimatedRegistrations: calculateEstimatedRegistrations(
          budget,
          meta.defaultCpr,
          meta.isPaid
        ),
        selected,
        sortOrder: index + 1,
      };
    });
  }

  async generateAssetDraft(input: GenerateAssetInput): Promise<AssetContent> {
    const { brief, assetType, channel, variantSeed = 0 } = input;
    const when = formatReadableDate(brief.eventDateTime, brief.timezone);
    const shortProg = compactProgram(brief.program, 18);
    const slug = slugify(`${brief.program}-${brief.eventType}`);
    const landingUrl = `connected.example.edu/${slug}`;

    if (assetType === "landing_page") {
      const headlines = [
        `${brief.program}: ${brief.title}`,
        `Join Connected University for ${brief.title}`,
        `Explore the ${brief.program} — Live ${brief.eventType}`,
      ];
      return {
        kind: "landing_page",
        headline: headlines[variantSeed % headlines.length],
        subheadline: `A live ${brief.eventType.toLowerCase()} hosted by Connected University faculty and admissions staff on ${when}. Designed for ${brief.audience}.`,
        eventSummary: `${brief.eventType} · ${when} · Virtual & interactive Q&A hosted at ${landingUrl}`,
        highlights: [
          `Curriculum overview and flexible scheduling for the ${brief.program}.`,
          "Live Q&A with faculty advisors and current student ambassadors.",
          "Step-by-step admissions timeline, prerequisites, and financial aid overview.",
          "Recordings shared with registered attendees within 2 business days.",
        ],
        ctaText: "Reserve Your Spot",
        contactEmail: "admissions@example.edu",
        disclaimer:
          "Event attendance is informational only. Admission decisions are based on a holistic review of each complete application and are not guaranteed.",
      };
    }

    if (assetType === "registration_form") {
      const titles = [
        `Register for ${brief.title}`,
        `Save Your Seat: ${brief.program} ${brief.eventType}`,
        `${brief.eventType} Registration`,
      ];
      return {
        kind: "registration_form",
        title: titles[variantSeed % titles.length],
        subtitle: `Connected University · ${when}. We will email your calendar invite and join link.`,
        submitLabel: "Complete Registration",
        fields: [
          {
            id: "f_first_name",
            name: "first_name",
            label: "First Name",
            type: "text",
            required: true,
            enabled: true,
          },
          {
            id: "f_last_name",
            name: "last_name",
            label: "Last Name",
            type: "text",
            required: true,
            enabled: true,
          },
          {
            id: "f_email",
            name: "email",
            label: "Email Address",
            type: "email",
            required: true,
            enabled: true,
          },
          {
            id: "f_term",
            name: "intended_term",
            label: "Intended Start Term",
            type: "select",
            required: false,
            enabled: true,
            options: ["Fall 2027", "Spring 2028", "Summer 2028", "Exploring"],
          },
          {
            id: "f_email_consent",
            name: "email_consent",
            label: "Email Communications Consent",
            type: "consent",
            required: false,
            enabled: true,
            consentText:
              "Yes, email me event reminders and Connected University program updates. I can unsubscribe at any time.",
          },
        ],
        privacyNote:
          "Questions? Contact admissions@example.edu. Connected University respects your inbox and never sells contact data.",
      };
    }

    const ch = channel ?? "google_search";

    if (ch === "google_search") {
      const headlines = [
        fitToLimit(`${shortProg} ${brief.eventType}`, 30),
        fitToLimit(`Explore ${shortProg}`, 30),
        fitToLimit(`Join ${shortProg} Live`, 30),
      ];
      const descriptions = [
        fitToLimit(
          `Join Connected University on ${when} for a live ${brief.program} Q&A. Register online.`,
          90
        ),
        fitToLimit(
          `Meet faculty and review ${brief.program} admissions steps live. RSVP for ${when}.`,
          90
        ),
        fitToLimit(
          `Explore the ${brief.program} curriculum built for busy schedules. Join us ${when}.`,
          90
        ),
      ];
      return {
        kind: "ad_copy",
        channel: ch,
        headline: headlines[variantSeed % headlines.length],
        description: descriptions[variantSeed % descriptions.length],
        cta: "Register Now",
        displayUrl: landingUrl,
      };
    }

    if (ch === "meta") {
      const headlines = [
        fitToLimit(`${brief.program} ${brief.eventType}`, 40),
        fitToLimit(`Meet ${shortProg} Faculty Live`, 40),
        fitToLimit(`Explore ${brief.program}`, 40),
      ];
      const primaryTexts = [
        fitToLimit(
          `Considering the ${brief.program}? Join Connected University on ${when} for a candid Q&A with faculty and admissions staff.`,
          125
        ),
        fitToLimit(
          `Get clear answers on ${brief.program} courses, deadlines, and tuition options at our live ${brief.eventType} on ${when}.`,
          125
        ),
      ];
      return {
        kind: "ad_copy",
        channel: ch,
        headline: headlines[variantSeed % headlines.length],
        primaryText: primaryTexts[variantSeed % primaryTexts.length],
        cta: "Learn More",
        displayUrl: landingUrl,
      };
    }

    if (ch === "linkedin") {
      const headlines = [
        fitToLimit(`${brief.program} ${brief.eventType} — ${when}`, 70),
        fitToLimit(`Inside the Connected University ${brief.program}`, 70),
      ];
      const intros = [
        fitToLimit(
          `Join Connected University on ${when} to explore how the ${brief.program} supports working professionals. Live Q&A included.`,
          150
        ),
        fitToLimit(
          `Thinking about your next step in ${brief.program}? Hear directly from faculty about coursework, flexibility, and admissions timelines.`,
          150
        ),
      ];
      return {
        kind: "ad_copy",
        channel: ch,
        headline: headlines[variantSeed % headlines.length],
        introText: intros[variantSeed % intros.length],
        cta: "Register",
        displayUrl: landingUrl,
      };
    }

    if (ch === "retargeting") {
      const headlines = [
        fitToLimit(`Still Exploring ${shortProg}?`, 40),
        fitToLimit(`Join Our Live ${shortProg} Q&A`, 40),
      ];
      const descriptions = [
        fitToLimit(
          `Pick up where you left off. Join our live ${brief.eventType} on ${when}.`,
          90
        ),
        fitToLimit(
          `Meet Connected University advisors live on ${when} for program Q&A.`,
          90
        ),
      ];
      return {
        kind: "ad_copy",
        channel: ch,
        headline: headlines[variantSeed % headlines.length],
        description: descriptions[variantSeed % descriptions.length],
        cta: "Reserve Seat",
        displayUrl: landingUrl,
      };
    }

    if (ch === "organic_social") {
      const posts = [
        fitToLimit(
          `Interested in the ${brief.program} at Connected University? We are hosting a live ${brief.eventType.toLowerCase()} on ${when} covering curriculum, flexible pacing, and application tips. Details and RSVP: ${landingUrl}`,
          280
        ),
        fitToLimit(
          `Mark your calendar for ${when}. Faculty and admissions advisors from Connected University will host an open Q&A for prospective ${brief.program} students. Register at ${landingUrl}`,
          280
        ),
      ];
      return {
        kind: "ad_copy",
        channel: ch,
        headline: `${brief.program} ${brief.eventType}`,
        primaryText: posts[variantSeed % posts.length],
        cta: "RSVP Link",
        displayUrl: landingUrl,
      };
    }

    const subjects = [
      fitToLimit(`You're invited: ${brief.program} ${brief.eventType}`, 60),
      fitToLimit(`Join us ${when} for ${brief.program} Q&A`, 60),
    ];
    const previews = [
      fitToLimit(
        `Meet faculty and admissions advisors at Connected University on ${when}.`,
        90
      ),
      fitToLimit(
        `Curriculum overview, timeline, and live Q&A for prospective applicants.`,
        90
      ),
    ];
    return {
      kind: "ad_copy",
      channel: "email_nurture",
      headline: subjects[variantSeed % subjects.length],
      subject: subjects[variantSeed % subjects.length],
      previewText: previews[variantSeed % previews.length],
      body: [
        `Hello,`,
        ``,
        `We are hosting a live ${brief.eventType.toLowerCase()} for the ${brief.program} at Connected University on ${when}.`,
        ``,
        `During this session, faculty and admissions advisors will walk through:`,
        `- Program coursework and pacing for ${brief.audience}`,
        `- Application requirements and upcoming review dates`,
        `- Financial aid options and open Q&A`,
        ``,
        `Register at: https://${landingUrl}`,
        ``,
        `Warm regards,`,
        `Connected University Admissions`,
        `admissions@example.edu`,
        ``,
        `---`,
        `Connected University, 100 Campus Way, Example City, ST 00000`,
        `To opt out of future event invitations, click unsubscribe: https://connected.example.edu/unsubscribe`,
      ].join("\n"),
      cta: "Register Now",
      displayUrl: landingUrl,
    };
  }
}
