"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import type { SessionUser } from "@/types/domain";

interface LandingHeroProps {
  currentUser: SessionUser | null;
  providerLabel: string;
}

const ACTIVITY_CARDS = [
  {
    icon: "check" as const,
    title: "Plan approved for Online MBA",
    detail: "4 paid channels selected · $4,000 budget allocated.",
    time: "9:04 AM",
  },
  {
    icon: "shield" as const,
    title: "Google Search copy verified",
    detail: "Headline 28/30 chars · 34 CFR 668 & spam check clear.",
    time: "9:20 AM",
  },
  {
    icon: "sliders" as const,
    title: "Ad budget adjusted",
    detail: "Moved $250 from Meta to LinkedIn · +2 est. regs.",
    time: "9:46 AM",
  },
];

export function LandingHero({ currentUser, providerLabel }: LandingHeroProps) {
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);

  async function signInAs(email: string) {
    setLoadingEmail(email);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        window.location.href = "/campaigns";
      }
    } finally {
      setLoadingEmail(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <section className="relative flex min-h-[92vh] w-full flex-col justify-between overflow-hidden">
        <img
          src="/hero-campus.jpg"
          alt="Sunlit Connected University rooftop courtyard and glass greenhouse"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(105deg, rgba(16, 52, 98, 0.62) 0%, rgba(22, 68, 122, 0.40) 44%, rgba(255, 255, 255, 0) 74%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28"
          style={{
            background:
              "linear-gradient(to bottom, rgba(22, 68, 122, 0.28), transparent)",
          }}
        />

        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-6 sm:px-10">
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-3xl font-medium tracking-tight text-white drop-shadow-sm">
              EDMO 360
            </span>
            <span className="hidden text-xs font-medium text-white/85 sm:inline">
              Connected University
            </span>
          </div>

          <nav className="flex items-center gap-2.5">
            <a
              href="#workflow"
              className="glass-pill hidden rounded-full px-4 py-2 text-sm font-medium text-white hover:bg-white/35 transition-colors md:inline-flex"
            >
              Workflow
            </a>
            <a
              href="#guardrails"
              className="glass-pill hidden rounded-full px-4 py-2 text-sm font-medium text-white hover:bg-white/35 transition-colors md:inline-flex"
            >
              Guardrails
            </a>
            <button
              type="button"
              onClick={() => signInAs("maya.patel@example.edu")}
              disabled={loadingEmail !== null}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-sm font-medium text-ink shadow-glass hover:bg-white/95 transition-all disabled:opacity-70"
            >
              {currentUser?.role === "marketing"
                ? "Open planner"
                : loadingEmail === "maya.patel@example.edu"
                  ? "Signing in..."
                  : "Sign in"}
              <ChevronRight className="h-4 w-4" />
            </button>
          </nav>
        </header>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-12 sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div className="max-w-xl">
            <h1 className="font-serif text-5xl font-medium leading-[1.06] tracking-tight text-white drop-shadow-sm sm:text-6xl">
              Plan university campaigns people approve
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/95 drop-shadow-sm sm:text-lg">
              Turn an event brief into channel budgets, compliant drafts, and
              launch-ready assets—with human approval and server-enforced rules
              at every step.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => signInAs("maya.patel@example.edu")}
                disabled={loadingEmail !== null}
                className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-ink shadow-glass hover:bg-white/95 transition-all disabled:opacity-70"
              >
                {loadingEmail === "maya.patel@example.edu"
                  ? "Entering Studio..."
                  : "Open as Marketing"}
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => signInAs("jordan.lee@example.edu")}
                disabled={loadingEmail !== null}
                className="inline-flex items-center gap-2 rounded-full bg-ink/55 px-5 py-3 text-sm font-medium text-white backdrop-blur-md border border-white/25 hover:bg-ink/70 transition-all disabled:opacity-70"
              >
                <Lock className="h-3.5 w-3.5" />
                {loadingEmail === "jordan.lee@example.edu"
                  ? "Switching..."
                  : "Test Advisor 403"}
              </button>
            </div>

            <p className="mt-4 text-xs text-white/85 drop-shadow-sm">
              Demo accounts use fictional{" "}
              <span className="font-mono">@example.edu</span> addresses backed by
              signed HTTP-only cookies.
            </p>
          </div>

          <div className="mt-10 flex w-full max-w-sm flex-col gap-3 lg:mt-0 lg:self-end lg:pb-8">
            {ACTIVITY_CARDS.map((item) => (
              <div
                key={item.title}
                className="glass-card flex items-start gap-3 rounded-2xl px-4 py-3.5"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-skybrand-tint text-skybrand">
                  {item.icon === "check" ? (
                    <CheckCircle2 className="h-4 w-4 text-pass" />
                  ) : item.icon === "shield" ? (
                    <ShieldCheck className="h-4 w-4 text-skybrand" />
                  ) : (
                    <SlidersHorizontal className="h-4 w-4 text-warn" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.title}
                    </p>
                    <span className="shrink-0 text-[11px] font-medium tabular-nums text-ink-muted">
                      {item.time}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-muted">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex justify-center pb-7">
          <a
            href="#workflow"
            className="inline-flex items-center gap-2 rounded-full bg-white/95 px-5 py-2 text-xs font-medium text-ink shadow-glass backdrop-blur-md hover:bg-white transition-colors"
          >
            <span className="h-2 w-2 rounded-full bg-pass" />
            <span>
              Connected University · {providerLabel} generator ready
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
          </a>
        </div>
      </section>

      <div className="campus-world-bg">
        <div
          className="pointer-events-none h-16 w-full"
          style={{
            background:
              "linear-gradient(to bottom, rgba(229, 239, 247, 0.65), rgba(246, 250, 253, 0))",
          }}
        />

        <section
          id="workflow"
          className="mx-auto max-w-6xl px-6 pb-20 pt-10 sm:px-10"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
              How it works
            </p>
            <h2 className="mt-2.5 font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl">
              Four clear steps from brief to launch
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              Drafts are prepared automatically, checked against university and
              channel rules, and released only after a marketer approves them.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Event Brief",
                desc: "Capture program, event type, date, audience, goal, and paid budget—or pre-fill from a single sentence.",
              },
              {
                step: "02",
                title: "Channel Plan",
                desc: "Compare 4–6 channels with clear cost-per-registration math, adjust budgets, and approve the mix.",
              },
              {
                step: "03",
                title: "Drafts & Review",
                desc: "Edit ad copy, landing page, and registration form beside realistic channel previews before approving.",
              },
              {
                step: "04",
                title: "Confirm Launch",
                desc: "Go live only when every asset is approved, with a full record of who changed and approved what.",
              },
            ].map((card) => (
              <div
                key={card.step}
                className="glass-panel rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <span className="font-serif text-sm font-medium tabular-nums text-skybrand">
                  {card.step}
                </span>
                <h3 className="mt-3 font-serif text-2xl font-medium text-ink">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          id="guardrails"
          className="mx-auto max-w-6xl px-6 pb-24 pt-2 sm:px-10"
        >
          <div className="glass-panel rounded-[2rem] p-8 sm:p-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
                Campaign checks
              </p>
              <h2 className="mt-2.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
                Guardrails before anything goes live
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
                Every draft is checked server-side against admissions rules, ad
                platform limits, and common inbox spam signals before a marketer
                can approve it.
              </p>
            </div>

            <div className="mt-10 grid gap-10 border-t border-borderline/80 pt-8 md:grid-cols-2 md:gap-0 md:divide-x md:divide-borderline/80">
              <div className="md:pr-10">
                <h3 className="font-serif text-2xl font-medium text-ink">
                  What stops approval
                </h3>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Must be resolved before an asset can be signed off or
                  launched.
                </p>
                <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-ink/90">
                  <li>
                    Google Search headlines over 30 characters or descriptions
                    over 90.
                  </li>
                  <li>
                    Copy promising guaranteed admission, jobs, promotions, or
                    salaries.
                  </li>
                  <li>
                    Clear disclaimers like &ldquo;admission is not
                    guaranteed&rdquo; pass cleanly.
                  </li>
                  <li>
                    Registration forms missing an active email-consent checkbox.
                  </li>
                </ul>
              </div>

              <div className="md:pl-10">
                <h3 className="font-serif text-2xl font-medium text-ink">
                  What gets flagged early
                </h3>
                <p className="mt-1.5 text-sm text-ink-muted">
                  Advisory warnings scored from 0 to 10 so drafts stay readable
                  and deliverable.
                </p>
                <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-ink/90">
                  <li>All-caps wording and repeated exclamation marks.</li>
                  <li>
                    High-pressure urgency phrases and shortened links in ad
                    copy.
                  </li>
                  <li>
                    Deceptive &ldquo;Re:&rdquo; subjects or emails missing an
                    unsubscribe footer.
                  </li>
                  <li>
                    Meta ads that call out a reader&apos;s personal struggles
                    directly.
                  </li>
                </ul>
              </div>
            </div>

            <p className="mt-8 border-t border-borderline/60 pt-5 text-xs text-ink-muted">
              Informed by U.S. Dept. of Education misrepresentation rules (34 CFR
              § 668.71), FTC CAN-SPAM guidelines, and published Google, Meta, and
              LinkedIn ad standards.
            </p>
          </div>
        </section>

        <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 pb-10 text-xs text-ink-muted sm:px-10">
          <div className="flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-4 py-1.5 backdrop-blur-md">
            <span className="font-serif text-sm font-medium text-ink">
              EDMO 360
            </span>
            <span>·</span>
            <span>Connected University (fictional demo)</span>
          </div>
          <span className="rounded-full border border-white/80 bg-white/75 px-4 py-1.5 backdrop-blur-md">
            All emails use @example.edu · Zero external keys required
          </span>
        </footer>
      </div>
    </div>
  );
}
