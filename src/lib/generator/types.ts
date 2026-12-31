import type {
  AssetContent,
  AssetType,
  CampaignBriefInput,
  ChannelKey,
} from "@/types/domain";

export interface GeneratedRecommendation {
  channel: ChannelKey;
  label: string;
  audience: string;
  rationale: string;
  isPaid: boolean;
  costPerRegistration: number;
  budget: number;
  estimatedRegistrations: number;
  selected: boolean;
  sortOrder: number;
}

export interface GenerateAssetInput {
  brief: CampaignBriefInput;
  assetType: AssetType;
  channel?: ChannelKey;
  variantSeed?: number;
}

export interface GeneratedAssetDraft {
  content: AssetContent;
  providerUsed: string;
}

export interface CampaignGenerator {
  readonly providerName: "template" | "gemini";
  generateRecommendations(
    brief: CampaignBriefInput
  ): Promise<GeneratedRecommendation[]>;
  generateAssetDraft(input: GenerateAssetInput): Promise<AssetContent>;
  generateAssetDraftWithMeta?(
    input: GenerateAssetInput
  ): Promise<GeneratedAssetDraft>;
}
