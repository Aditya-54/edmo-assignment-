"use client";

import type { ComplianceResult, SpamScoreResult } from "@/types/domain";

interface SpamPolicyShieldProps {
  compliance: ComplianceResult;
  spam: SpamScoreResult;
}

export function SpamPolicyShield({ compliance, spam }: SpamPolicyShieldProps) {
  const meterColor =
    spam.level === "high"
      ? "bg-block"
      : spam.level === "medium"
        ? "bg-warn"
        : "bg-pass";

  const statusText = !compliance.passed
    ? "Blocked"
    : spam.level === "high"
      ? "High spam risk"
      : spam.level === "medium"
        ? "Some warnings"
        : "Clear";

  const statusTone = !compliance.passed
    ? "text-block"
    : spam.level === "high"
      ? "text-block"
      : spam.level === "medium"
        ? "text-warn"
        : "text-pass";

  return (
    <div className="glass-panel rounded-3xl p-5">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-serif text-lg font-medium text-ink">
          Review checks
        </h3>
        <span className={`text-xs font-medium tabular-nums ${statusTone}`}>
          {statusText} · {spam.score.toFixed(1)}/10
        </span>
      </div>

      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
        <div
          className={`h-full rounded-full transition-all duration-300 ${meterColor}`}
          style={{ width: `${Math.min(100, Math.max(4, spam.score * 10))}%` }}
        />
      </div>

      <div className="mt-4 border-t border-borderline/70 pt-3.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          Required before approval
        </p>

        {compliance.passed ? (
          <p className="mt-1.5 text-xs text-pass">
            All required checks pass.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-borderline/70">
            {compliance.errors.map((err, idx) => (
              <li
                key={`${err.code}-${idx}`}
                className="py-2.5 first:pt-1 last:pb-0 text-xs"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-block">{err.ruleRef}</span>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {err.field}
                  </span>
                </div>
                <p className="mt-0.5 text-ink">{err.message}</p>
                <p className="mt-0.5 text-ink-muted">{err.fixHint}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 border-t border-borderline/70 pt-3.5">
        <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          Advisory warnings
        </p>

        {spam.warnings.length === 0 ? (
          <p className="mt-1.5 text-xs text-ink-muted">
            No spam-trigger phrases or formatting issues detected.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-borderline/70">
            {spam.warnings.map((w, idx) => (
              <li
                key={`${w.ruleId}-${idx}`}
                className="py-2.5 first:pt-1 last:pb-0 text-xs"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium text-warn">{w.message}</span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted">
                    +{w.points.toFixed(1)}
                  </span>
                </div>
                <p className="mt-0.5 text-ink-muted">{w.fixHint}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
