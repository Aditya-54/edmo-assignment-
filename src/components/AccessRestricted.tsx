"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { SessionUser } from "@/types/domain";
import { AppHeader } from "./AppHeader";

interface AccessRestrictedProps {
  user: SessionUser;
  providerLabel?: string;
}

export function AccessRestricted({
  user,
  providerLabel,
}: AccessRestrictedProps) {
  const [probeResult, setProbeResult] = useState<{
    status: number;
    body: string;
  } | null>(null);
  const [probing, setProbing] = useState(false);
  const [switching, setSwitching] = useState(false);

  async function probeApi() {
    setProbing(true);
    try {
      const res = await fetch("/api/campaigns");
      const json = await res.json();
      setProbeResult({
        status: res.status,
        body: JSON.stringify(json, null, 2),
      });
    } finally {
      setProbing(false);
    }
  }

  async function switchToMarketing() {
    setSwitching(true);
    await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "maya.patel@example.edu" }),
    });
    window.location.href = "/campaigns";
  }

  return (
    <div className="min-h-screen campus-world-bg">
      <AppHeader user={user} providerLabel={providerLabel} />

      <main className="mx-auto max-w-2xl px-6 py-20">
        <div className="glass-panel rounded-[2rem] p-8 sm:p-11">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
            Restricted access
          </p>
          <h1 className="mt-2.5 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Campaign Planner is limited to Marketing staff
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            You are signed in as{" "}
            <span className="font-medium text-ink">
              {user.name} ({user.email})
            </span>{" "}
            with the{" "}
            <span className="font-medium text-ink">Admissions Advisor</span>{" "}
            role. Advisors cannot view briefs, edit assets, approve plans, or
            launch campaigns through the interface or the API.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={switchToMarketing}
              disabled={switching}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white hover:bg-ink/90 transition-colors disabled:opacity-60"
            >
              Switch to Maya Patel (Marketing)
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={probeApi}
              disabled={probing}
              className="inline-flex items-center gap-2 rounded-full border border-borderline/90 bg-white/80 px-5 py-2.5 text-sm font-medium text-ink hover:bg-white transition-colors disabled:opacity-60"
            >
              {probing ? "Checking..." : "Test API block"}
            </button>
          </div>

          {probeResult ? (
            <div className="mt-7 border-t border-borderline/80 pt-5">
              <div className="mb-2 flex items-center justify-between text-xs text-ink-muted">
                <span>GET /api/campaigns response</span>
                <span className="font-mono font-semibold tabular-nums text-block">
                  Status {probeResult.status}
                </span>
              </div>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-2xl border border-borderline/70 bg-white/75 p-4 font-mono text-xs leading-relaxed text-ink/90">
                {probeResult.body}
              </pre>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
