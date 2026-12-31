"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Calendar, Database, Plus, Target, X } from "lucide-react";
import { formatCurrency, formatEventDate } from "@/lib/utils";
import type { Campaign, CampaignBriefInput, SessionUser } from "@/types/domain";
import { AppHeader } from "./AppHeader";
import { BriefForm } from "./studio/BriefForm";

interface CampaignsDashboardProps {
  user: SessionUser;
  initialCampaigns: Campaign[];
  providerLabel: string;
  storageLabel: string;
}

const STATUS_STYLE: Record<
  Campaign["status"],
  { label: string; className: string }
> = {
  plan_ready: {
    label: "Plan Ready",
    className: "bg-skybrand-tint text-skybrand-dark border-skybrand/25",
  },
  plan_approved: {
    label: "Plan Approved",
    className: "bg-warn-bg text-warn border-warn/25",
  },
  drafts_ready: {
    label: "Drafts in Review",
    className: "bg-warn-bg text-warn border-warn/25",
  },
  launched: {
    label: "Live (Simulated)",
    className: "bg-pass-bg text-pass border-pass/25",
  },
};

export function CampaignsDashboard({
  user,
  initialCampaigns,
  providerLabel,
  storageLabel,
}: CampaignsDashboardProps) {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [showCreate, setShowCreate] = useState(initialCampaigns.length === 0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(brief: CampaignBriefInput) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(brief),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create campaign brief.");
        return;
      }
      setCampaigns((prev) => [data.campaign, ...prev]);
      router.push(`/campaigns/${data.campaign.id}`);
    } catch {
      setError("Network error while creating campaign brief.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen campus-world-bg">
      <AppHeader
        user={user}
        activeNav="campaigns"
        providerLabel={providerLabel}
      />

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
              Connected University · Enrollment Marketing
            </p>
            <h1 className="mt-1.5 font-serif text-4xl font-medium tracking-tight text-ink sm:text-5xl">
              Campaign Planner
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Turn event briefs into reviewed, policy-compliant campaigns ready
              for launch.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-medium text-ink-muted backdrop-blur-md sm:inline-flex">
              <Database className="h-3.5 w-3.5 text-skybrand" />
              {storageLabel}
            </span>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-ink/90 transition-colors"
            >
              {showCreate ? (
                <>
                  <X className="h-4 w-4" /> Close brief
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" /> New event brief
                </>
              )}
            </button>
          </div>
        </div>

        {showCreate ? (
          <div className="mt-8 glass-panel rounded-3xl p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-medium text-ink">
              Step 1 — Create Event Brief
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Enter your event details to generate 4–6 channel recommendations
              with estimated registrations.
            </p>
            <div className="mt-6">
              <BriefForm
                onSubmit={handleCreate}
                submitting={submitting}
                error={error}
              />
            </div>
          </div>
        ) : null}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {campaigns.map((c) => {
            const badge = STATUS_STYLE[c.status];
            return (
              <Link
                key={c.id}
                href={`/campaigns/${c.id}`}
                className="group glass-panel flex flex-col justify-between rounded-3xl p-6 hover:border-skybrand/45 hover:shadow-glass transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-xs font-medium text-skybrand">
                      {c.program} · {c.eventType}
                    </span>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-medium text-ink group-hover:text-skybrand-dark transition-colors">
                    {c.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-ink-muted">{c.audience}</p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-borderline pt-4 text-xs text-ink-muted">
                  <div className="flex flex-wrap items-center gap-4 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatEventDate(c.eventDateTime, c.timezone)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Target className="h-3.5 w-3.5" />
                      {c.registrationGoal} regs
                    </span>
                    <span className="font-semibold text-ink">
                      {formatCurrency(c.paidBudget)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-ink group-hover:text-skybrand">
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
