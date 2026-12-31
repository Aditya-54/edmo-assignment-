import { GeminiCampaignGenerator } from "./gemini";
import { TemplateCampaignGenerator } from "./template";
import type { CampaignGenerator } from "./types";

export function getCampaignGenerator(): CampaignGenerator {
  const provider = (process.env.GENERATOR_PROVIDER ?? "template").toLowerCase();
  if (provider === "gemini" && process.env.GEMINI_API_KEY?.trim()) {
    return new GeminiCampaignGenerator();
  }
  return new TemplateCampaignGenerator();
}

export function getActiveProviderLabel(): string {
  const provider = (process.env.GENERATOR_PROVIDER ?? "template").toLowerCase();
  if (provider === "gemini" && process.env.GEMINI_API_KEY?.trim()) {
    return "Gemini API";
  }
  return "Template (offline)";
}

export type {
  CampaignGenerator,
  GenerateAssetInput,
  GeneratedRecommendation,
} from "./types";
