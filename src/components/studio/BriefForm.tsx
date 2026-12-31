"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { parseBriefSentence } from "@/lib/quick-fill";
import type { CampaignBriefInput, EventType } from "@/types/domain";

interface BriefFormProps {
  onSubmit: (brief: CampaignBriefInput) => Promise<void>;
  submitting: boolean;
  error?: string | null;
}

const EVENT_TYPES: EventType[] = [
  "Webinar",
  "Open House",
  "Info Session",
  "Campus Tour",
  "Application Workshop",
];

export function BriefForm({ onSubmit, submitting, error }: BriefFormProps) {
  const [quickInput, setQuickInput] = useState("");
  const [quickNote, setQuickNote] = useState<string | null>(null);

  const [form, setForm] = useState<CampaignBriefInput>({
    eventType: "Webinar",
    program: "MS in Data Science",
    title: "MS in Data Science Live Info Webinar",
    eventDateTime: "2027-02-10T18:00",
    timezone: "ET",
    audience: "Career switchers and early-career analysts",
    registrationGoal: 90,
    paidBudget: 3500,
  });

  function applyQuickFill() {
    const parsed = parseBriefSentence(quickInput);
    const matchedKeys = Object.keys(parsed);
    if (matchedKeys.length === 0) {
      setQuickNote("Could not detect fields. Try mentioning event type, program, date, or $budget.");
      return;
    }
    setForm((prev) => ({ ...prev, ...parsed }));
    setQuickNote(`Pre-filled ${matchedKeys.length} field(s) using offline parser: ${matchedKeys.join(", ")}.`);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="rounded-2xl border border-borderline/80 bg-white/65 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink">
            Quick-fill from a sentence
          </p>
          <span className="text-[11px] text-ink-muted">Offline parser</span>
        </div>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={quickInput}
            onChange={(e) => setQuickInput(e.target.value)}
            placeholder='e.g. "Webinar for the Online MBA on Jan 14 with $4,000 for 120 registrations"'
            className="flex-1 rounded-xl border border-borderline bg-white/90 px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-skybrand focus:outline-none"
          />
          <button
            type="button"
            onClick={applyQuickFill}
            className="inline-flex items-center justify-center rounded-full border border-borderline bg-white px-4 py-2 text-xs font-semibold text-ink hover:bg-skybrand-tint hover:text-skybrand-dark transition-colors"
          >
            Pre-fill form
          </button>
        </div>
        {quickNote ? (
          <p className="mt-2 text-xs text-ink-muted">{quickNote}</p>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-block/25 bg-block-bg px-4 py-3 text-sm text-block">
          {error}
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold text-ink">Event Type</span>
          <select
            value={form.eventType}
            onChange={(e) =>
              setForm({ ...form, eventType: e.target.value as EventType })
            }
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none"
          >
            {EVENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Program</span>
          <input
            type="text"
            required
            value={form.program}
            onChange={(e) => setForm({ ...form, program: e.target.value })}
            placeholder="e.g. Online MBA"
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none"
          />
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold text-ink">Event Title</span>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Online MBA Executive Webinar"
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Date &amp; Time</span>
          <input
            type="datetime-local"
            required
            value={form.eventDateTime}
            onChange={(e) =>
              setForm({ ...form, eventDateTime: e.target.value })
            }
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm tabular-nums text-ink focus:border-skybrand focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Timezone</span>
          <select
            value={form.timezone}
            onChange={(e) =>
              setForm({
                ...form,
                timezone: e.target.value as "ET" | "CT" | "MT" | "PT",
              })
            }
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none"
          >
            <option value="ET">Eastern Time (ET)</option>
            <option value="CT">Central Time (CT)</option>
            <option value="MT">Mountain Time (MT)</option>
            <option value="PT">Pacific Time (PT)</option>
          </select>
        </label>

        <label className="block sm:col-span-2">
          <span className="text-xs font-semibold text-ink">Target Audience</span>
          <input
            type="text"
            required
            value={form.audience}
            onChange={(e) => setForm({ ...form, audience: e.target.value })}
            placeholder="e.g. Working professionals with 3–7 years of experience"
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">
            Registration Goal
          </span>
          <input
            type="number"
            min={1}
            max={50000}
            required
            value={form.registrationGoal}
            onChange={(e) =>
              setForm({
                ...form,
                registrationGoal: Number(e.target.value) || 0,
              })
            }
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm tabular-nums text-ink focus:border-skybrand focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">
            Paid Media Budget (USD)
          </span>
          <input
            type="number"
            min={0}
            max={500000}
            required
            value={form.paidBudget}
            onChange={(e) =>
              setForm({ ...form, paidBudget: Number(e.target.value) || 0 })
            }
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm tabular-nums text-ink focus:border-skybrand focus:outline-none"
          />
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-ink/90 transition-colors disabled:opacity-60"
        >
          {submitting
            ? "Generating Recommendations..."
            : "Generate Campaign Recommendations"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
