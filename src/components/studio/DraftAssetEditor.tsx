"use client";

import { CHANNEL_META } from "@/lib/cpr";
import type { AssetContent, FormField } from "@/types/domain";

interface DraftAssetEditorProps {
  content: AssetContent;
  disabled: boolean;
  onChange: (next: AssetContent) => void;
}

function CharCounter({ value, max }: { value: string; max?: number }) {
  if (!max) return null;
  const over = value.length > max;
  return (
    <span
      className={`font-mono text-[11px] font-semibold tabular-nums ${
        over ? "text-block" : "text-ink-muted"
      }`}
    >
      {value.length} / {max}
    </span>
  );
}

export function DraftAssetEditor({
  content,
  disabled,
  onChange,
}: DraftAssetEditorProps) {
  if (content.kind === "ad_copy") {
    const limits = CHANNEL_META[content.channel].limits;

    return (
      <div className="space-y-4">
        {content.channel !== "organic_social" &&
        content.channel !== "email_nurture" ? (
          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Headline</span>
              <CharCounter value={content.headline} max={limits.headline} />
            </div>
            <input
              type="text"
              disabled={disabled}
              value={content.headline}
              onChange={(e) =>
                onChange({ ...content, headline: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
        ) : null}

        {content.channel === "google_search" ||
        content.channel === "retargeting" ? (
          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Description</span>
              <CharCounter
                value={content.description ?? ""}
                max={limits.description}
              />
            </div>
            <textarea
              rows={3}
              disabled={disabled}
              value={content.description ?? ""}
              onChange={(e) =>
                onChange({ ...content, description: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
        ) : null}

        {content.channel === "meta" || content.channel === "organic_social" ? (
          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">
                {content.channel === "meta" ? "Primary Text" : "Post Text"}
              </span>
              <CharCounter
                value={content.primaryText ?? ""}
                max={limits.primaryText}
              />
            </div>
            <textarea
              rows={4}
              disabled={disabled}
              value={content.primaryText ?? ""}
              onChange={(e) =>
                onChange({ ...content, primaryText: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
        ) : null}

        {content.channel === "linkedin" ? (
          <label className="block">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">Intro Text</span>
              <CharCounter
                value={content.introText ?? ""}
                max={limits.introText}
              />
            </div>
            <textarea
              rows={4}
              disabled={disabled}
              value={content.introText ?? ""}
              onChange={(e) =>
                onChange({ ...content, introText: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
        ) : null}

        {content.channel === "email_nurture" ? (
          <>
            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">
                  Subject Line
                </span>
                <CharCounter
                  value={content.subject ?? ""}
                  max={limits.subject}
                />
              </div>
              <input
                type="text"
                disabled={disabled}
                value={content.subject ?? ""}
                onChange={(e) =>
                  onChange({
                    ...content,
                    subject: e.target.value,
                    headline: e.target.value,
                  })
                }
                className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">
                  Preview Text
                </span>
                <CharCounter
                  value={content.previewText ?? ""}
                  max={limits.previewText}
                />
              </div>
              <input
                type="text"
                disabled={disabled}
                value={content.previewText ?? ""}
                onChange={(e) =>
                  onChange({ ...content, previewText: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink">
                  Email Body
                </span>
                <CharCounter value={content.body ?? ""} max={limits.body} />
              </div>
              <textarea
                rows={9}
                disabled={disabled}
                value={content.body ?? ""}
                onChange={(e) => onChange({ ...content, body: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 font-sans text-xs leading-relaxed text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
              />
            </label>
          </>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-ink">CTA Label</span>
            <input
              type="text"
              disabled={disabled}
              value={content.cta}
              onChange={(e) => onChange({ ...content, cta: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink">Display URL</span>
            <input
              type="text"
              disabled={disabled}
              value={content.displayUrl}
              onChange={(e) =>
                onChange({ ...content, displayUrl: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
        </div>
      </div>
    );
  }

  if (content.kind === "landing_page") {
    return (
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-semibold text-ink">Hero Headline</span>
          <input
            type="text"
            disabled={disabled}
            value={content.headline}
            onChange={(e) => onChange({ ...content, headline: e.target.value })}
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold text-ink">Subheadline</span>
          <textarea
            rows={2}
            disabled={disabled}
            value={content.subheadline}
            onChange={(e) =>
              onChange({ ...content, subheadline: e.target.value })
            }
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
          />
        </label>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-ink">Value Highlights</span>
          {content.highlights.map((h, i) => (
            <input
              key={i}
              type="text"
              disabled={disabled}
              value={h}
              onChange={(e) => {
                const next = [...content.highlights];
                next[i] = e.target.value;
                onChange({ ...content, highlights: next });
              }}
              className="w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-semibold text-ink">CTA Button</span>
            <input
              type="text"
              disabled={disabled}
              value={content.ctaText}
              onChange={(e) =>
                onChange({ ...content, ctaText: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-ink">
              Contact Email (@example.edu)
            </span>
            <input
              type="email"
              disabled={disabled}
              value={content.contactEmail}
              onChange={(e) =>
                onChange({ ...content, contactEmail: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-semibold text-ink">
            Admissions Disclaimer
          </span>
          <textarea
            rows={2}
            disabled={disabled}
            value={content.disclaimer}
            onChange={(e) =>
              onChange({ ...content, disclaimer: e.target.value })
            }
            className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-xs text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
          />
        </label>
      </div>
    );
  }

  function updateField(id: string, patch: Partial<FormField>) {
    if (content.kind !== "registration_form") return;
    onChange({
      ...content,
      fields: content.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  }

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="text-xs font-semibold text-ink">Form Title</span>
        <input
          type="text"
          disabled={disabled}
          value={content.title}
          onChange={(e) => onChange({ ...content, title: e.target.value })}
          className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
        />
      </label>

      <label className="block">
        <span className="text-xs font-semibold text-ink">Subtitle</span>
        <input
          type="text"
          disabled={disabled}
          value={content.subtitle}
          onChange={(e) => onChange({ ...content, subtitle: e.target.value })}
          className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-sm text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
        />
      </label>

      <div>
        <span className="text-xs font-semibold text-ink">
          Form Fields (toggle Email Consent off to test Step 4 guard)
        </span>
        <div className="mt-2 space-y-2.5">
          {content.fields.map((field) => (
            <div
              key={field.id}
              className={`rounded-xl border p-3 ${
                field.type === "consent"
                  ? field.enabled
                    ? "border-pass/30 bg-pass-bg/35"
                    : "border-block/30 bg-block-bg/40"
                  : "border-borderline bg-canvas/40"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                  <input
                    type="checkbox"
                    disabled={disabled}
                    checked={field.enabled}
                    onChange={(e) =>
                      updateField(field.id, { enabled: e.target.checked })
                    }
                    className="h-4 w-4 rounded accent-skybrand"
                  />
                  {field.label}
                  {field.type === "consent" ? (
                    <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-pass border border-pass/25">
                      Required for compliance
                    </span>
                  ) : null}
                </label>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                  <input
                    type="checkbox"
                    disabled={disabled || !field.enabled}
                    checked={field.required}
                    onChange={(e) =>
                      updateField(field.id, { required: e.target.checked })
                    }
                    className="h-3.5 w-3.5 rounded"
                  />
                  Required input
                </label>
              </div>

              {field.type === "consent" ? (
                <textarea
                  rows={2}
                  disabled={disabled || !field.enabled}
                  value={field.consentText ?? ""}
                  onChange={(e) =>
                    updateField(field.id, { consentText: e.target.value })
                  }
                  placeholder="Enter explicit email opt-in text..."
                  className="mt-2 w-full rounded-lg border border-borderline bg-surface px-3 py-1.5 text-xs text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
                />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <label className="block">
        <span className="text-xs font-semibold text-ink">Privacy Note</span>
        <input
          type="text"
          disabled={disabled}
          value={content.privacyNote}
          onChange={(e) =>
            onChange({ ...content, privacyNote: e.target.value })
          }
          className="mt-1.5 w-full rounded-xl border border-borderline bg-surface px-3.5 py-2 text-xs text-ink focus:border-skybrand focus:outline-none disabled:bg-canvas"
        />
      </label>
    </div>
  );
}
