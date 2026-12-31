"use client";

import { formatAuditTime } from "@/lib/utils";
import type { AuditLogEntry } from "@/types/domain";

interface AuditTimelineProps {
  logs: AuditLogEntry[];
}

function getDotClass(action: string) {
  if (action === "campaign.launched" || action.includes("approved")) {
    return "bg-pass";
  }
  if (action.includes("blocked")) {
    return "bg-block";
  }
  if (action.includes("edited") || action.includes("regenerated")) {
    return "bg-warn";
  }
  return "bg-skybrand";
}

export function AuditTimeline({ logs }: AuditTimelineProps) {
  if (logs.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-8 text-center text-sm text-ink-muted">
        No audit events recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {logs.map((entry) => (
        <div
          key={entry.id}
          className="glass-panel flex items-start gap-3.5 rounded-2xl px-5 py-4"
        >
          <span
            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${getDotClass(entry.action)}`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-medium text-ink">{entry.summary}</p>
              <span className="text-xs tabular-nums text-ink-muted">
                {formatAuditTime(entry.createdAt)}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              {entry.actorName} ({entry.actorEmail}) ·{" "}
              <span className="font-mono text-[11px]">{entry.action}</span>
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
