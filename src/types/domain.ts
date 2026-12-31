import { z } from "zod";

export const UserRoleSchema = z.enum(["marketing", "admissions_advisor"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title: string;
}

export const EventTypeSchema = z.enum([
  "Webinar",
  "Open House",
  "Info Session",
  "Campus Tour",
  "Application Workshop",
]);
export type EventType = z.infer<typeof EventTypeSchema>;

export const ChannelKeySchema = z.enum([
  "google_search",
  "meta",
  "linkedin",
  "retargeting",
  "organic_social",
  "email_nurture",
]);
export type ChannelKey = z.infer<typeof ChannelKeySchema>;

export const CampaignStatusSchema = z.enum([
  "plan_ready",
  "plan_approved",
  "drafts_ready",
  "launched",
]);
export type CampaignStatus = z.infer<typeof CampaignStatusSchema>;

export const AssetTypeSchema = z.enum([
  "ad_copy",
  "landing_page",
  "registration_form",
]);
export type AssetType = z.infer<typeof AssetTypeSchema>;

export const AssetStatusSchema = z.enum(["draft", "approved"]);
export type AssetStatus = z.infer<typeof AssetStatusSchema>;

export const CampaignBriefInputSchema = z.object({
  eventType: EventTypeSchema,
  program: z.string().trim().min(2, "Program name is required").max(80),
  title: z.string().trim().min(4, "Event title must be at least 4 characters").max(120),
  eventDateTime: z.string().trim().min(8, "Date and time is required"),
  timezone: z.enum(["ET", "CT", "MT", "PT"]).default("ET"),
  audience: z.string().trim().min(4, "Target audience is required").max(220),
  registrationGoal: z.coerce
    .number()
    .int()
    .min(1, "Registration goal must be at least 1")
    .max(50000),
  paidBudget: z.coerce
    .number()
    .min(0, "Paid budget cannot be negative")
    .max(500000),
});
export type CampaignBriefInput = z.infer<typeof CampaignBriefInputSchema>;

export interface CampaignRecommendation {
  id: string;
  campaignId: string;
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

export const RecommendationUpdateSchema = z.object({
  recommendations: z
    .array(
      z.object({
        id: z.string().min(1),
        selected: z.boolean(),
        budget: z.coerce.number().min(0).max(500000),
      })
    )
    .min(1),
});
export type RecommendationUpdateInput = z.infer<typeof RecommendationUpdateSchema>;

export interface AdCopyContent {
  kind: "ad_copy";
  channel: ChannelKey;
  headline: string;
  description?: string;
  primaryText?: string;
  introText?: string;
  subject?: string;
  previewText?: string;
  body?: string;
  cta: string;
  displayUrl: string;
}

export interface LandingPageContent {
  kind: "landing_page";
  headline: string;
  subheadline: string;
  eventSummary: string;
  highlights: string[];
  ctaText: string;
  contactEmail: string;
  disclaimer: string;
}

export interface FormField {
  id: string;
  name: string;
  label: string;
  type: "text" | "email" | "select" | "consent";
  required: boolean;
  enabled: boolean;
  options?: string[];
  consentText?: string;
}

export interface RegistrationFormContent {
  kind: "registration_form";
  title: string;
  subtitle: string;
  submitLabel: string;
  fields: FormField[];
  privacyNote: string;
}

export type AssetContent =
  | AdCopyContent
  | LandingPageContent
  | RegistrationFormContent;

export const AdCopyContentSchema = z.object({
  kind: z.literal("ad_copy"),
  channel: ChannelKeySchema,
  headline: z.string().max(400),
  description: z.string().max(1000).optional(),
  primaryText: z.string().max(1500).optional(),
  introText: z.string().max(1500).optional(),
  subject: z.string().max(300).optional(),
  previewText: z.string().max(400).optional(),
  body: z.string().max(4000).optional(),
  cta: z.string().max(80),
  displayUrl: z.string().max(200),
});

export const LandingPageContentSchema = z.object({
  kind: z.literal("landing_page"),
  headline: z.string().max(300),
  subheadline: z.string().max(500),
  eventSummary: z.string().max(600),
  highlights: z.array(z.string().max(300)).min(1).max(8),
  ctaText: z.string().max(100),
  contactEmail: z.string().max(200),
  disclaimer: z.string().max(600),
});

export const FormFieldSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  label: z.string().min(1).max(200),
  type: z.enum(["text", "email", "select", "consent"]),
  required: z.boolean(),
  enabled: z.boolean(),
  options: z.array(z.string()).optional(),
  consentText: z.string().max(600).optional(),
});

export const RegistrationFormContentSchema = z.object({
  kind: z.literal("registration_form"),
  title: z.string().max(200),
  subtitle: z.string().max(400),
  submitLabel: z.string().max(100),
  fields: z.array(FormFieldSchema).min(1).max(15),
  privacyNote: z.string().max(500),
});

export const AssetContentSchema = z.discriminatedUnion("kind", [
  AdCopyContentSchema,
  LandingPageContentSchema,
  RegistrationFormContentSchema,
]);

export interface CampaignAsset {
  id: string;
  campaignId: string;
  recommendationId: string | null;
  type: AssetType;
  channel: ChannelKey | null;
  title: string;
  status: AssetStatus;
  content: AssetContent;
  generatorProvider: string;
  version: number;
  approvedAt: string | null;
  approvedByEmail: string | null;
  updatedAt: string;
}

export interface LaunchRecord {
  id: string;
  campaignId: string;
  assetId: string;
  channel: string;
  label: string;
  budget: number;
  externalSimId: string;
  simulatedUrl: string;
  status: "live_simulated";
  launchedAt: string;
}

export interface AuditLogEntry {
  id: string;
  campaignId: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  entityType: "campaign" | "plan" | "asset" | "launch";
  entityId: string;
  summary: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface Campaign {
  id: string;
  eventType: EventType;
  program: string;
  title: string;
  eventDateTime: string;
  timezone: "ET" | "CT" | "MT" | "PT";
  audience: string;
  registrationGoal: number;
  paidBudget: number;
  status: CampaignStatus;
  planApprovedAt: string | null;
  planApprovedByEmail: string | null;
  launchedAt: string | null;
  launchedByEmail: string | null;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignDetail extends Campaign {
  recommendations: CampaignRecommendation[];
  assets: CampaignAsset[];
  launchRecords: LaunchRecord[];
  auditLogs: AuditLogEntry[];
}

export interface ComplianceIssue {
  code: string;
  ruleRef: string;
  field: string;
  severity: "error";
  message: string;
  match?: string;
  fixHint: string;
}

export interface ComplianceResult {
  passed: boolean;
  errors: ComplianceIssue[];
}

export interface SpamWarning {
  ruleId: string;
  field: string;
  points: number;
  message: string;
  match?: string;
  fixHint: string;
}

export interface SpamScoreResult {
  score: number;
  level: "low" | "medium" | "high";
  warnings: SpamWarning[];
}
