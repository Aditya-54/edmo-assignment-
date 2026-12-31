"use client";

import { Check, ExternalLink, Globe, Mail, ThumbsUp } from "lucide-react";
import type { AssetContent } from "@/types/domain";

interface AssetPreviewProps {
  content: AssetContent;
}

function renderWithOverflow(text: string, max: number) {
  if (text.length <= max) return <span>{text}</span>;
  return (
    <>
      <span>{text.slice(0, max)}</span>
      <span className="rounded bg-block-bg px-0.5 text-block underline decoration-block/60">
        {text.slice(max)}
      </span>
    </>
  );
}

export function AssetPreview({ content }: AssetPreviewProps) {
  if (content.kind === "ad_copy" && content.channel === "google_search") {
    return (
      <div className="glass-panel rounded-3xl p-4">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          Google Search preview
        </p>
        <div className="rounded-xl border border-borderline bg-canvas/50 p-4">
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <span className="font-semibold text-ink">Sponsored</span>
            <span>·</span>
            <Globe className="h-3 w-3" />
            <span className="truncate">{content.displayUrl}</span>
          </div>
          <p className="mt-1.5 text-lg font-medium leading-snug text-[#1A0DAB]">
            {renderWithOverflow(content.headline, 30)}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#4D5156]">
            {renderWithOverflow(content.description ?? "", 90)}
          </p>
        </div>
      </div>
    );
  }

  if (
    content.kind === "ad_copy" &&
    (content.channel === "meta" || content.channel === "organic_social")
  ) {
    const isMeta = content.channel === "meta";
    const maxPrimary = isMeta ? 125 : 280;
    return (
      <div className="glass-panel rounded-3xl p-4">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          {isMeta ? "Meta feed preview" : "Organic post preview"}
        </p>
        <div className="overflow-hidden rounded-xl border border-borderline bg-white">
          <div className="flex items-center gap-2.5 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-skybrand text-xs font-serif font-semibold text-white">
              CU
            </div>
            <div>
              <p className="text-xs font-semibold text-ink">
                Connected University
              </p>
              <p className="text-[11px] text-ink-muted">
                {isMeta ? "Sponsored" : "Official Campus Feed · Just now"}
              </p>
            </div>
          </div>
          <p className="px-3 pb-3 text-xs leading-relaxed text-ink">
            {renderWithOverflow(content.primaryText ?? "", maxPrimary)}
          </p>
          <div className="flex items-center justify-between border-t border-borderline bg-canvas/70 px-3 py-2.5">
            <div className="min-w-0 pr-2">
              <p className="truncate text-[10px] uppercase text-ink-muted">
                {content.displayUrl}
              </p>
              <p className="truncate text-xs font-semibold text-ink">
                {isMeta
                  ? renderWithOverflow(content.headline, 40)
                  : content.headline}
              </p>
            </div>
            <span className="shrink-0 rounded-md border border-borderline bg-white px-2.5 py-1 text-[11px] font-semibold text-ink">
              {content.cta}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (content.kind === "ad_copy" && content.channel === "linkedin") {
    return (
      <div className="glass-panel rounded-3xl p-4">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          LinkedIn preview
        </p>
        <div className="overflow-hidden rounded-xl border border-borderline bg-white">
          <div className="flex items-center gap-2.5 p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-ink text-xs font-serif font-semibold text-white">
              CU
            </div>
            <div>
              <p className="text-xs font-semibold text-ink">
                Connected University
              </p>
              <p className="text-[11px] text-ink-muted">Promoted</p>
            </div>
          </div>
          <p className="px-3 pb-3 text-xs leading-relaxed text-ink">
            {renderWithOverflow(content.introText ?? "", 150)}
          </p>
          <div className="flex items-center justify-between border-t border-borderline bg-skybrand-tint/45 px-3 py-2.5">
            <p className="truncate pr-2 text-xs font-semibold text-ink">
              {renderWithOverflow(content.headline, 70)}
            </p>
            <span className="shrink-0 rounded-full border border-skybrand px-3 py-1 text-[11px] font-semibold text-skybrand">
              {content.cta}
            </span>
          </div>
          <div className="flex items-center gap-4 border-t border-borderline px-3 py-1.5 text-[11px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <ThumbsUp className="h-3 w-3" /> Like
            </span>
            <span>Share</span>
          </div>
        </div>
      </div>
    );
  }

  if (content.kind === "ad_copy" && content.channel === "retargeting") {
    return (
      <div className="glass-panel rounded-3xl p-4">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          Retargeting card preview
        </p>
        <div className="rounded-xl border border-borderline bg-gradient-to-br from-skybrand-tint via-white to-pass-bg/40 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-skybrand">
            Connected University · Reminder
          </p>
          <p className="mt-1.5 text-base font-serif font-medium text-ink">
            {renderWithOverflow(content.headline, 40)}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {renderWithOverflow(content.description ?? "", 90)}
          </p>
          <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-medium text-white">
            {content.cta}
            <ExternalLink className="h-3 w-3" />
          </span>
        </div>
      </div>
    );
  }

  if (content.kind === "ad_copy" && content.channel === "email_nurture") {
    return (
      <div className="glass-panel rounded-3xl p-4">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          Email inbox preview
        </p>
        <div className="overflow-hidden rounded-xl border border-borderline bg-white">
          <div className="border-b border-borderline bg-canvas/70 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <Mail className="h-3.5 w-3.5 text-skybrand" />
              Connected University Admissions
              <span className="font-normal text-ink-muted">
                &lt;admissions@example.edu&gt;
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold text-ink">
              {renderWithOverflow(content.subject ?? content.headline, 60)}
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {renderWithOverflow(content.previewText ?? "", 90)}
            </p>
          </div>
          <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap px-3.5 py-3 font-sans text-xs leading-relaxed text-ink/90">
            {content.body}
          </pre>
        </div>
      </div>
    );
  }

  if (content.kind === "landing_page") {
    return (
      <div className="glass-panel rounded-3xl p-4">
        <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          Landing page preview
        </p>
        <div className="overflow-hidden rounded-xl border border-borderline bg-white">
          <div className="bg-gradient-to-br from-skybrand-tint to-white p-4 border-b border-borderline">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-skybrand">
              Connected University Event
            </p>
            <h4 className="mt-1 font-serif text-lg font-medium leading-snug text-ink">
              {content.headline}
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
              {content.subheadline}
            </p>
            <span className="mt-3 inline-flex rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-medium text-white">
              {content.ctaText}
            </span>
          </div>
          <div className="p-4">
            <ul className="space-y-1.5 text-xs text-ink/90">
              {content.highlights.map((h, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pass" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 border-t border-borderline pt-2.5 text-[10px] leading-relaxed text-ink-muted">
              {content.disclaimer} Contact: {content.contactEmail}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (content.kind !== "registration_form") {
    return null;
  }

  return (
    <div className="glass-panel rounded-3xl p-4">
      <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
        Registration form preview
      </p>
      <div className="rounded-xl border border-borderline bg-white p-4">
        <h4 className="font-serif text-lg font-medium text-ink">
          {content.title}
        </h4>
        <p className="mt-1 text-xs text-ink-muted">{content.subtitle}</p>
        <div className="mt-3.5 space-y-2.5">
          {content.fields
            .filter((f) => f.enabled)
            .map((field) =>
              field.type === "consent" ? (
                <label
                  key={field.id}
                  className="flex items-start gap-2 rounded-lg border border-pass/25 bg-pass-bg/45 p-2.5 text-xs text-ink"
                >
                  <input
                    type="checkbox"
                    disabled
                    className="mt-0.5 h-3.5 w-3.5 rounded"
                  />
                  <span>{field.consentText || field.label}</span>
                </label>
              ) : (
                <div key={field.id}>
                  <p className="mb-1 text-[11px] font-medium text-ink">
                    {field.label}
                    {field.required ? (
                      <span className="ml-0.5 text-block">*</span>
                    ) : null}
                  </p>
                  <div className="h-8 rounded-lg border border-borderline bg-canvas/50 px-2.5 text-xs leading-8 text-ink-muted">
                    {field.type === "select"
                      ? field.options?.[0] ?? "Select option"
                      : field.type === "email"
                        ? "student@example.edu"
                        : `Enter ${field.label.toLowerCase()}`}
                  </div>
                </div>
              )
            )}
        </div>
        <div className="mt-4 rounded-full bg-ink py-2 text-center text-xs font-medium text-white">
          {content.submitLabel}
        </div>
        <p className="mt-2.5 text-[10px] leading-relaxed text-ink-muted">
          {content.privacyNote}
        </p>
      </div>
    </div>
  );
}
