"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  History,
  Lock,
  RefreshCw,
  Rocket,
  Save,
  ShieldAlert,
} from "lucide-react";
import { runComplianceChecks } from "@/lib/compliance/checks";
import { calculateSpamScore } from "@/lib/compliance/spam-score";
import { calculateEstimatedRegistrations, CHANNEL_META } from "@/lib/cpr";
import { formatCurrency, formatEventDate } from "@/lib/utils";
import type {
  AssetContent,
  CampaignDetail,
  CampaignRecommendation,
  SessionUser,
} from "@/types/domain";
import { AppHeader } from "../AppHeader";
import { SpamPolicyShield } from "../compliance/SpamPolicyShield";
import { AssetPreview } from "../previews/AssetPreview";
import { AuditTimeline } from "./AuditTimeline";
import { DraftAssetEditor } from "./DraftAssetEditor";

type StudioTab = "plan" | "drafts" | "launch" | "audit";

interface CampaignStudioProps {
  user: SessionUser;
  initialCampaign: CampaignDetail;
  providerLabel: string;
}

export function CampaignStudio({
  user,
  initialCampaign,
  providerLabel,
}: CampaignStudioProps) {
  const [campaign, setCampaign] = useState<CampaignDetail>(initialCampaign);
  const [tab, setTab] = useState<StudioTab>(
    initialCampaign.status === "launched"
      ? "launch"
      : initialCampaign.assets.length > 0
        ? "drafts"
        : "plan"
  );

  const [recsDraft, setRecsDraft] = useState<CampaignRecommendation[]>(
    initialCampaign.recommendations
  );

  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(
    initialCampaign.assets[0]?.id ?? null
  );
  const [editorContent, setEditorContent] = useState<AssetContent | null>(
    initialCampaign.assets[0]?.content ?? null
  );
  const [dirtyAsset, setDirtyAsset] = useState(false);

  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    title: string;
    detail?: string;
    time: string;
  } | null>(null);

  const isLaunched = campaign.status === "launched";

  function notify(kind: "success" | "error", title: string, detail?: string) {
    setToast({
      kind,
      title,
      detail,
      time: new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }),
    });
  }

  function applyUpdatedCampaign(next: CampaignDetail, preserveSelectedId?: string | null) {
    setCampaign(next);
    setRecsDraft(next.recommendations);

    const targetId = preserveSelectedId ?? selectedAssetId;
    const found =
      next.assets.find((a) => a.id === targetId) ?? next.assets[0] ?? null;
    setSelectedAssetId(found?.id ?? null);
    setEditorContent(found ? structuredClone(found.content) : null);
    setDirtyAsset(false);
  }

  const planSummary = useMemo(() => {
    const selected = recsDraft.filter((r) => r.selected);
    const totalBudget = selected.reduce((s, r) => s + r.budget, 0);
    const totalEstRegs = selected.reduce(
      (s, r) => s + r.estimatedRegistrations,
      0
    );
    const overBudget = totalBudget > campaign.paidBudget;
    return { selected, totalBudget, totalEstRegs, overBudget };
  }, [recsDraft, campaign.paidBudget]);

  const activeAsset = useMemo(
    () => campaign.assets.find((a) => a.id === selectedAssetId) ?? null,
    [campaign.assets, selectedAssetId]
  );

  const liveCompliance = useMemo(
    () => (editorContent ? runComplianceChecks(editorContent) : null),
    [editorContent]
  );
  const liveSpam = useMemo(
    () => (editorContent ? calculateSpamScore(editorContent) : null),
    [editorContent]
  );

  const approvedCount = campaign.assets.filter(
    (a) => a.status === "approved"
  ).length;
  const allAssetsApproved =
    campaign.assets.length > 0 && approvedCount === campaign.assets.length;

  function selectAsset(assetId: string) {
    const found = campaign.assets.find((a) => a.id === assetId);
    if (!found) return;
    setSelectedAssetId(found.id);
    setEditorContent(structuredClone(found.content));
    setDirtyAsset(false);
  }

  function updateRecRow(id: string, patch: Partial<CampaignRecommendation>) {
    setRecsDraft((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextBudget =
          patch.budget !== undefined && row.isPaid
            ? Math.max(0, Math.round(patch.budget))
            : row.budget;
        const merged = { ...row, ...patch, budget: nextBudget };
        return {
          ...merged,
          estimatedRegistrations: calculateEstimatedRegistrations(
            merged.budget,
            merged.costPerRegistration,
            merged.isPaid
          ),
        };
      })
    );
  }

  async function savePlanEdits(silent = false): Promise<boolean> {
    setBusyAction("save-plan");
    try {
      const res = await fetch(`/api/campaigns/${campaign.id}/recommendations`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recommendations: recsDraft.map((r) => ({
            id: r.id,
            selected: r.selected,
            budget: r.budget,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("error", "Could not save plan", data.error);
        return false;
      }
      applyUpdatedCampaign(data.campaign);
      if (!silent) {
        notify("success", "Plan saved", "Budgets and selection persisted.");
      }
      return true;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleApprovePlanAndGenerate() {
    const saved = await savePlanEdits(true);
    if (!saved) return;

    setBusyAction("approve-plan");
    try {
      const approveRes = await fetch(
        `/api/campaigns/${campaign.id}/plan/approve`,
        { method: "POST" }
      );
      const approveData = await approveRes.json();
      if (!approveRes.ok) {
        notify("error", "Plan approval blocked", approveData.error);
        return;
      }

      const genRes = await fetch(
        `/api/campaigns/${campaign.id}/assets/generate`,
        { method: "POST" }
      );
      const genData = await genRes.json();
      if (!genRes.ok) {
        applyUpdatedCampaign(approveData.campaign);
        notify("error", "Draft generation failed", genData.error);
        return;
      }

      applyUpdatedCampaign(genData.campaign, genData.campaign.assets[0]?.id);
      setTab("drafts");
      notify(
        "success",
        "Plan approved & drafts generated",
        `${genData.campaign.assets.length} assets created ready for review.`
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveAsset(): Promise<boolean> {
    if (!activeAsset || !editorContent) return false;
    setBusyAction("save-asset");
    try {
      const res = await fetch(
        `/api/campaigns/${campaign.id}/assets/${activeAsset.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: editorContent }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        notify("error", "Save failed", data.error);
        return false;
      }
      applyUpdatedCampaign(data.campaign, activeAsset.id);
      notify(
        "success",
        `Saved "${activeAsset.title}"`,
        activeAsset.status === "approved"
          ? "Approval was reset to draft — re-approve after reviewing."
          : "Changes saved to persistent storage."
      );
      return true;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRegenerateAsset() {
    if (!activeAsset) return;
    setBusyAction("regen-asset");
    try {
      const res = await fetch(
        `/api/campaigns/${campaign.id}/assets/${activeAsset.id}/regenerate`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        notify("error", "Regenerate failed", data.error);
        return;
      }
      applyUpdatedCampaign(data.campaign, activeAsset.id);
      notify(
        "success",
        `Regenerated "${activeAsset.title}"`,
        "Status reset to draft for compliance review."
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function handleApproveAsset() {
    if (!activeAsset || !editorContent) return;
    if (dirtyAsset) {
      const saved = await handleSaveAsset();
      if (!saved) return;
    }

    setBusyAction("approve-asset");
    try {
      const res = await fetch(
        `/api/campaigns/${campaign.id}/assets/${activeAsset.id}/approve`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        notify(
          "error",
          `Approval blocked (HTTP ${res.status})`,
          data.error ?? "Fix compliance errors before approving."
        );
        const refreshed = await fetch(`/api/campaigns/${campaign.id}`);
        if (refreshed.ok) {
          const refJson = await refreshed.json();
          setCampaign((prev) => ({
            ...prev,
            auditLogs: refJson.campaign.auditLogs,
          }));
        }
        return;
      }
      applyUpdatedCampaign(data.campaign, activeAsset.id);
      notify(
        "success",
        `Approved "${activeAsset.title}"`,
        "Server compliance checks passed and audit entry recorded."
      );
    } finally {
      setBusyAction(null);
    }
  }

  function loadViolationSample() {
    if (!editorContent) return;
    if (editorContent.kind === "ad_copy") {
      if (editorContent.channel === "google_search") {
        setEditorContent({
          ...editorContent,
          headline: "GUARANTEED ADMISSION TO MBA!! Apply Now",
          description:
            "100% job placement and double your salary after graduation. Call 555-234-5678. Limited time offer!!",
        });
      } else if (editorContent.channel === "meta") {
        setEditorContent({
          ...editorContent,
          headline: "GUARANTEED ADMISSION!!",
          primaryText:
            "Are you struggling with debt? Guaranteed job placement! Act now at bit.ly/mba-now!!",
        });
      } else if (editorContent.channel === "email_nurture") {
        setEditorContent({
          ...editorContent,
          subject: "Re: GUARANTEED ADMISSION!!",
          headline: "Re: GUARANTEED ADMISSION!!",
          body: "Act now! Guaranteed job after graduation. Click here: bit.ly/mba-info",
        });
      } else {
        setEditorContent({
          ...editorContent,
          headline: "GUARANTEED ADMISSION!!",
          introText: editorContent.introText
            ? "Double your salary with guaranteed placement!! Act now!"
            : undefined,
          primaryText: editorContent.primaryText
            ? "Double your salary with guaranteed placement!! Act now!"
            : undefined,
          description: editorContent.description
            ? "Double your salary with guaranteed placement!! Act now!"
            : undefined,
        });
      }
    } else if (editorContent.kind === "landing_page") {
      setEditorContent({
        ...editorContent,
        headline: "Guaranteed Admission & 100% Job Placement!!",
      });
    } else {
      setEditorContent({
        ...editorContent,
        fields: editorContent.fields.map((f) =>
          f.type === "consent" ? { ...f, enabled: false } : f
        ),
      });
    }
    setDirtyAsset(true);
    notify(
      "error",
      "Loaded sample violation",
      "Save and try Approve to verify the server HTTP 422 guardrail."
    );
  }

  async function handleConfirmLaunch() {
    setBusyAction("launch");
    try {
      const res = await fetch(`/api/campaigns/${campaign.id}/launch`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setShowLaunchModal(false);
        notify("error", `Launch blocked (HTTP ${res.status})`, data.error);
        return;
      }
      setShowLaunchModal(false);
      applyUpdatedCampaign(data.campaign);
      setTab("launch");
      notify(
        "success",
        "Campaign launched (simulated)",
        `${data.campaign.launchRecords.length} assets are now marked live.`
      );
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="min-h-screen campus-world-bg pb-20">
      <AppHeader
        user={user}
        activeNav="detail"
        campaignTitle={campaign.title}
        providerLabel={providerLabel}
      />

      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm">
          <div className="glass-card flex items-start gap-3 rounded-2xl px-4 py-3.5">
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                toast.kind === "success"
                  ? "bg-pass-bg text-pass"
                  : "bg-block-bg text-block"
              }`}
            >
              {toast.kind === "success" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <ShieldAlert className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-ink">{toast.title}</p>
                <span className="text-[10px] tabular-nums text-ink-muted">
                  {toast.time}
                </span>
              </div>
              {toast.detail ? (
                <p className="mt-0.5 text-xs text-ink-muted">{toast.detail}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-xs text-ink-muted hover:text-ink"
            >
              ×
            </button>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-skybrand">
                {campaign.program} · {campaign.eventType}
              </span>
              <span className="text-borderline">•</span>
              <span className="text-ink-muted tabular-nums">
                {formatEventDate(campaign.eventDateTime, campaign.timezone)}
              </span>
            </div>
            <h1 className="mt-1 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">
              {campaign.title}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Audience: {campaign.audience} · Goal:{" "}
              <span className="font-medium text-ink tabular-nums">
                {campaign.registrationGoal} registrations
              </span>{" "}
              · Brief budget:{" "}
              <span className="font-medium text-ink tabular-nums">
                {formatCurrency(campaign.paidBudget)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isLaunched ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-pass/30 bg-pass-bg px-3.5 py-1.5 text-xs font-semibold text-pass">
                <span className="h-2 w-2 rounded-full bg-pass" />
                Live (Simulated)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-borderline bg-surface px-3.5 py-1.5 text-xs font-medium text-ink-muted tabular-nums">
                Assets approved: {approvedCount}/{campaign.assets.length || 0}
              </span>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2 border-b border-borderline pb-4">
          {[
            { id: "plan" as const, label: "1. Channel Plan" },
            {
              id: "drafts" as const,
              label: `2. Drafts & Shield (${approvedCount}/${campaign.assets.length})`,
              disabled: campaign.assets.length === 0,
            },
            {
              id: "launch" as const,
              label: isLaunched ? "3. What Went Live" : "3. Launch Gate",
              disabled: campaign.assets.length === 0,
            },
            {
              id: "audit" as const,
              label: `Audit Log (${campaign.auditLogs.length})`,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={item.disabled}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                tab === item.id
                  ? "bg-ink text-white"
                  : "border border-borderline bg-surface text-ink hover:bg-skybrand-tint hover:text-skybrand-dark"
              }`}
            >
              {item.id === "audit" ? <History className="h-3.5 w-3.5" /> : null}
              {item.id === "launch" ? <Rocket className="h-3.5 w-3.5" /> : null}
              {item.label}
            </button>
          ))}
        </div>

        {tab === "plan" ? (
          <div className="mt-6 space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              {recsDraft.map((rec) => {
                const meta = CHANNEL_META[rec.channel];
                return (
                  <div
                    key={rec.id}
                    className={`rounded-3xl border p-5 backdrop-blur-md transition-all ${
                      rec.selected
                        ? "glass-panel border-skybrand/40"
                        : "bg-white/45 border-white/60 opacity-75"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          disabled={isLaunched}
                          checked={rec.selected}
                          onChange={(e) =>
                            updateRecRow(rec.id, { selected: e.target.checked })
                          }
                          className="h-4 w-4 rounded accent-skybrand"
                        />
                        <span className="font-serif text-xl font-medium text-ink">
                          {rec.label}
                        </span>
                      </label>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          rec.isPaid
                            ? "bg-skybrand-tint text-skybrand-dark"
                            : "bg-pass-bg text-pass"
                        }`}
                      >
                        {rec.isPaid
                          ? `CPR $${rec.costPerRegistration}`
                          : "Owned · $0 paid"}
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-ink-muted">
                      <span className="font-semibold text-ink">Audience:</span>{" "}
                      {rec.audience}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {rec.rationale}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-borderline pt-3.5">
                      <label className="flex items-center gap-2 text-xs font-medium text-ink">
                        <span>Budget:</span>
                        {rec.isPaid ? (
                          <input
                            type="number"
                            min={0}
                            step={50}
                            disabled={isLaunched}
                            value={rec.budget}
                            onChange={(e) =>
                              updateRecRow(rec.id, {
                                budget: Number(e.target.value) || 0,
                              })
                            }
                            className="w-28 rounded-lg border border-borderline bg-canvas/60 px-2.5 py-1.5 text-sm font-semibold tabular-nums text-ink focus:border-skybrand focus:bg-surface focus:outline-none disabled:opacity-60"
                          />
                        ) : (
                          <span className="font-semibold tabular-nums text-ink-muted">
                            $0
                          </span>
                        )}
                      </label>

                      <div className="text-right">
                        <p className="text-lg font-semibold tabular-nums text-ink">
                          {rec.estimatedRegistrations} est. regs
                        </p>
                        <p className="text-[11px] text-ink-muted">
                          {rec.isPaid
                            ? `${formatCurrency(rec.budget)} ÷ $${rec.costPerRegistration}`
                            : meta.benchmarkNote.split("(")[0].trim()}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="glass-panel rounded-3xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6 tabular-nums">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Selected Budget
                    </p>
                    <p
                      className={`text-xl font-semibold ${
                        planSummary.overBudget ? "text-warn" : "text-ink"
                      }`}
                    >
                      {formatCurrency(planSummary.totalBudget)}{" "}
                      <span className="text-xs font-normal text-ink-muted">
                        / {formatCurrency(campaign.paidBudget)} brief
                      </span>
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                      Est. Registrations vs Goal
                    </p>
                    <p className="text-xl font-semibold text-ink">
                      {planSummary.totalEstRegs}{" "}
                      <span className="text-xs font-normal text-ink-muted">
                        / {campaign.registrationGoal} goal (
                        {planSummary.totalEstRegs >= campaign.registrationGoal
                          ? `+${planSummary.totalEstRegs - campaign.registrationGoal} surplus`
                          : `${planSummary.totalEstRegs - campaign.registrationGoal} gap`}
                        )
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isLaunched || busyAction !== null}
                    onClick={() => savePlanEdits(false)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-borderline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Plan
                  </button>

                  <button
                    type="button"
                    disabled={
                      isLaunched ||
                      busyAction !== null ||
                      planSummary.selected.length === 0
                    }
                    onClick={handleApprovePlanAndGenerate}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-white hover:bg-ink/90 disabled:opacity-50"
                  >
                    {busyAction === "approve-plan"
                      ? "Approving & Generating..."
                      : campaign.assets.length > 0
                        ? "Re-Approve Plan & Regenerate Drafts"
                        : "Approve Plan & Generate Drafts"}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {planSummary.overBudget ? (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-warn/25 bg-warn-bg px-3.5 py-2 text-xs text-warn">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Selected paid budget exceeds the event brief by{" "}
                  {formatCurrency(
                    planSummary.totalBudget - campaign.paidBudget
                  )}
                  . Soft warning only — you may adjust budgets or still approve.
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {tab === "drafts" && activeAsset && editorContent && liveCompliance && liveSpam ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-12">
            <aside className="space-y-2 lg:col-span-3">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Campaign Assets ({campaign.assets.length})
              </p>
              {campaign.assets.map((asset) => {
                const isSelected = asset.id === activeAsset.id;
                const check = runComplianceChecks(asset.content);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => selectAsset(asset.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left transition-all ${
                      isSelected
                        ? "glass-panel border-skybrand/50"
                        : "border-white/75 bg-white/55 hover:bg-white/80 backdrop-blur-md"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">
                        {asset.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                        v{asset.version} · {asset.generatorProvider}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        asset.status === "approved"
                          ? "bg-pass-bg text-pass"
                          : !check.passed
                            ? "bg-block-bg text-block"
                            : "bg-warn-bg text-warn"
                      }`}
                    >
                      {asset.status === "approved"
                        ? "Approved"
                        : !check.passed
                          ? "Blocked"
                          : "Draft"}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setTab("launch")}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full border border-borderline bg-surface px-4 py-2.5 text-xs font-semibold text-ink hover:bg-skybrand-tint hover:text-skybrand-dark transition-colors"
              >
                Review Launch Gate ({approvedCount}/{campaign.assets.length})
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </aside>

            <section className="glass-panel rounded-3xl p-5 lg:col-span-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-borderline pb-3.5">
                <div>
                  <h2 className="font-serif text-2xl font-medium text-ink">
                    {activeAsset.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {activeAsset.status === "approved"
                      ? `Approved by ${activeAsset.approvedByEmail} — editing resets status to draft.`
                      : "Review, edit, or regenerate before approving."}
                  </p>
                </div>

                {!isLaunched ? (
                  <button
                    type="button"
                    onClick={loadViolationSample}
                    className="inline-flex items-center gap-1 rounded-full border border-block/25 bg-block-bg/60 px-2.5 py-1 text-[11px] font-semibold text-block hover:bg-block-bg"
                  >
                    <ShieldAlert className="h-3 w-3" />
                    Test violation
                  </button>
                ) : null}
              </div>

              <DraftAssetEditor
                content={editorContent}
                disabled={isLaunched}
                onChange={(next) => {
                  setEditorContent(next);
                  setDirtyAsset(true);
                }}
              />

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-borderline pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isLaunched || !dirtyAsset || busyAction !== null}
                    onClick={handleSaveAsset}
                    className="inline-flex items-center gap-1.5 rounded-full border border-borderline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas disabled:opacity-45"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {busyAction === "save-asset" ? "Saving..." : "Save Edit"}
                  </button>

                  <button
                    type="button"
                    disabled={isLaunched || busyAction !== null}
                    onClick={handleRegenerateAsset}
                    className="inline-flex items-center gap-1.5 rounded-full border border-borderline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-skybrand-tint hover:text-skybrand-dark disabled:opacity-45"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Regenerate
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isLaunched || busyAction !== null}
                  onClick={handleApproveAsset}
                  className="inline-flex items-center gap-1.5 rounded-full bg-pass px-5 py-2 text-xs font-semibold text-white hover:bg-pass/90 disabled:opacity-45"
                >
                  <Check className="h-3.5 w-3.5" />
                  {busyAction === "approve-asset"
                    ? "Checking..."
                    : activeAsset.status === "approved" && !dirtyAsset
                      ? "Approved"
                      : "Approve Asset"}
                </button>
              </div>
            </section>

            <aside className="space-y-4 lg:col-span-4">
              <AssetPreview content={editorContent} />
              <SpamPolicyShield compliance={liveCompliance} spam={liveSpam} />
            </aside>
          </div>
        ) : null}

        {tab === "launch" ? (
          <div className="mt-6 space-y-5">
            {isLaunched ? (
              <div className="glass-panel rounded-3xl border-pass/30 p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-pass-bg px-3 py-1 text-xs font-semibold text-pass">
                      <span className="h-2 w-2 rounded-full bg-pass" />
                      Simulated Launch Complete
                    </span>
                    <h2 className="mt-2 font-serif text-3xl font-medium text-ink">
                      What Went Live
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      Launched by {campaign.launchedByEmail} on{" "}
                      {campaign.launchedAt
                        ? formatEventDate(campaign.launchedAt, campaign.timezone)
                        : "—"}
                      . All records below are simulated (no real ads posted).
                    </p>
                  </div>
                </div>

                <div className="mt-6 divide-y divide-borderline rounded-2xl border border-borderline">
                  {campaign.launchRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-ink">{rec.label}</p>
                        <p className="font-mono text-xs text-ink-muted">
                          {rec.externalSimId} · {rec.simulatedUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {rec.budget > 0 ? (
                          <span className="text-xs font-semibold tabular-nums text-ink">
                            {formatCurrency(rec.budget)}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1 rounded-full bg-pass-bg px-2.5 py-0.5 text-[11px] font-semibold text-pass">
                          Live
                          <ExternalLink className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-6 sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-skybrand">
                      Final Approval Gate
                    </p>
                    <h2 className="mt-1 font-serif text-3xl font-medium text-ink">
                      Launch Readiness Checklist
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      Every asset must pass compliance checks and be approved by
                      a Marketing user before launch unlocks.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!allAssetsApproved || busyAction !== null}
                    onClick={() => setShowLaunchModal(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Rocket className="h-4 w-4" />
                    Confirm &amp; Launch Campaigns
                  </button>
                </div>

                <div className="mt-6 divide-y divide-borderline rounded-2xl border border-borderline">
                  {campaign.assets.map((asset) => {
                    const check = runComplianceChecks(asset.content);
                    const spam = calculateSpamScore(asset.content);
                    return (
                      <div
                        key={asset.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex items-center gap-3">
                          {asset.status === "approved" && check.passed ? (
                            <CheckCircle2 className="h-5 w-5 text-pass" />
                          ) : (
                            <Lock className="h-5 w-5 text-ink-muted" />
                          )}
                          <div>
                            <p className="text-sm font-semibold text-ink">
                              {asset.title}
                            </p>
                            <p className="text-xs text-ink-muted tabular-nums">
                              v{asset.version} · Spam risk {spam.score.toFixed(1)}
                              /10 ({spam.level})
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              asset.status === "approved"
                                ? "bg-pass-bg text-pass"
                                : !check.passed
                                  ? "bg-block-bg text-block"
                                  : "bg-warn-bg text-warn"
                            }`}
                          >
                            {asset.status === "approved"
                              ? "Approved"
                              : !check.passed
                                ? "Compliance Blocked"
                                : "Needs Approval"}
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              selectAsset(asset.id);
                              setTab("drafts");
                            }}
                            className="text-xs font-medium text-skybrand hover:underline"
                          >
                            Open
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : null}

        {tab === "audit" ? (
          <div className="mt-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl font-medium text-ink">
                  Audit Trail
                </h2>
                <p className="text-xs text-ink-muted">
                  Every edit, approval, blocked check, regeneration, and launch
                  is recorded with user, role, and timestamp.
                </p>
              </div>
            </div>
            <AuditTimeline logs={campaign.auditLogs} />
          </div>
        ) : null}
      </main>

      {showLaunchModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-white/85 bg-white/95 p-6 shadow-glass backdrop-blur-md">
            <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
              Confirm launch
            </p>
            <h3 className="mt-2 font-serif text-2xl font-medium text-ink">
              Launch {campaign.title}?
            </h3>
            <p className="mt-2 text-sm text-ink-muted">
              The server will re-verify all compliance checks across{" "}
              <span className="font-semibold text-ink">
                {campaign.assets.length} approved assets
              </span>{" "}
              and mark them live (simulated, no real ad spend occurs).
            </p>
            <div className="mt-4 rounded-xl border border-borderline bg-canvas/70 p-3.5 text-xs tabular-nums space-y-1">
              <div className="flex justify-between">
                <span className="text-ink-muted">Approved channels</span>
                <span className="font-semibold text-ink">
                  {campaign.recommendations.filter((r) => r.selected).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Selected paid budget</span>
                <span className="font-semibold text-ink">
                  {formatCurrency(
                    campaign.recommendations
                      .filter((r) => r.selected)
                      .reduce((s, r) => s + r.budget, 0)
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Event date</span>
                <span className="font-semibold text-ink">
                  {formatEventDate(campaign.eventDateTime, campaign.timezone)}
                </span>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowLaunchModal(false)}
                className="rounded-full border border-borderline bg-surface px-4 py-2 text-xs font-semibold text-ink hover:bg-canvas"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction === "launch"}
                onClick={handleConfirmLaunch}
                className="inline-flex items-center gap-1.5 rounded-full bg-pass px-5 py-2 text-xs font-semibold text-white hover:bg-pass/90 disabled:opacity-50"
              >
                <Rocket className="h-3.5 w-3.5" />
                {busyAction === "launch" ? "Launching..." : "Confirm Launch"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
