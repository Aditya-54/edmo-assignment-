import { AssetContentSchema, type AssetContent } from "@/types/domain";
import { TemplateCampaignGenerator } from "./template";
import type {
  CampaignGenerator,
  GenerateAssetInput,
  GeneratedAssetDraft,
  GeneratedRecommendation,
} from "./types";

export class GeminiCampaignGenerator implements CampaignGenerator {
  readonly providerName = "gemini" as const;
  private readonly fallback = new TemplateCampaignGenerator();

  private getApiKey(): string | null {
    const key = process.env.GEMINI_API_KEY?.trim();
    return key ? key : null;
  }

  async generateRecommendations(
    brief: Parameters<CampaignGenerator["generateRecommendations"]>[0]
  ): Promise<GeneratedRecommendation[]> {
    // Channel math (CPR, allocation, estimated regs) remains deterministic so budgets stay auditable.
    return this.fallback.generateRecommendations(brief);
  }

  async generateAssetDraft(input: GenerateAssetInput): Promise<AssetContent> {
    const { content } = await this.generateAssetDraftWithMeta(input);
    return content;
  }

  async generateAssetDraftWithMeta(
    input: GenerateAssetInput
  ): Promise<GeneratedAssetDraft> {
    const apiKey = this.getApiKey();
    const baseTemplate = await this.fallback.generateAssetDraft(input);
    if (!apiKey) {
      return { content: baseTemplate, providerUsed: "template (fallback)" };
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

    const prompt = [
      `You are writing compliant US higher-education admissions marketing copy for "Connected University" (fictional, use @example.edu).`,
      `Rules you MUST obey:`,
      `- Google Search headline <= 30 chars, description <= 90 chars.`,
      `- Never promise guaranteed admission, acceptance, jobs, promotions, or salaries.`,
      `- Keep tone calm, factual, and professional (no ALL-CAPS, no "!!", no hype words).`,
      `- For email assets, keep a fictional physical address and unsubscribe link.`,
      `- For registration_form assets, keep the enabled email_consent field.`,
      `Event brief: ${JSON.stringify(input.brief)}`,
      `Return ONLY valid JSON matching the exact shape of this draft (do not wrap in markdown):`,
      JSON.stringify(baseTemplate),
    ].join("\n");

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!response.ok) {
        console.warn(
          `[GeminiCampaignGenerator] HTTP ${response.status} on ${model} — falling back to template generator.`
        );
        return { content: baseTemplate, providerUsed: "template (fallback)" };
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        return { content: baseTemplate, providerUsed: "template (fallback)" };
      }

      const parsed = JSON.parse(rawText);
      const validated = AssetContentSchema.safeParse(parsed);
      if (!validated.success || validated.data.kind !== baseTemplate.kind) {
        return { content: baseTemplate, providerUsed: "template (fallback)" };
      }
      return { content: validated.data, providerUsed: `gemini (${model})` };
    } catch {
      return { content: baseTemplate, providerUsed: "template (fallback)" };
    }
  }
}
