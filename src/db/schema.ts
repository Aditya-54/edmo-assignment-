import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
} from "drizzle-orm/pg-core";
import type {
  AssetContent,
  AssetStatus,
  AssetType,
  CampaignStatus,
  ChannelKey,
  EventType,
  UserRole,
} from "@/types/domain";

export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey(),
  eventType: text("event_type").$type<EventType>().notNull(),
  program: text("program").notNull(),
  title: text("title").notNull(),
  eventDateTime: text("event_date_time").notNull(),
  timezone: text("timezone").$type<"ET" | "CT" | "MT" | "PT">().notNull(),
  audience: text("audience").notNull(),
  registrationGoal: integer("registration_goal").notNull(),
  paidBudget: integer("paid_budget").notNull(),
  status: text("status").$type<CampaignStatus>().notNull(),
  planApprovedAt: text("plan_approved_at"),
  planApprovedByEmail: text("plan_approved_by_email"),
  launchedAt: text("launched_at"),
  launchedByEmail: text("launched_by_email"),
  createdByEmail: text("created_by_email").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const campaignRecommendations = pgTable("campaign_recommendations", {
  id: text("id").primaryKey(),
  campaignId: text("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),
  channel: text("channel").$type<ChannelKey>().notNull(),
  label: text("label").notNull(),
  audience: text("audience").notNull(),
  rationale: text("rationale").notNull(),
  isPaid: boolean("is_paid").notNull(),
  costPerRegistration: integer("cost_per_registration").notNull(),
  budget: integer("budget").notNull(),
  estimatedRegistrations: integer("estimated_registrations").notNull(),
  selected: boolean("selected").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const campaignAssets = pgTable("campaign_assets", {
  id: text("id").primaryKey(),
  campaignId: text("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),
  recommendationId: text("recommendation_id"),
  type: text("type").$type<AssetType>().notNull(),
  channel: text("channel").$type<ChannelKey>(),
  title: text("title").notNull(),
  status: text("status").$type<AssetStatus>().notNull(),
  content: jsonb("content").$type<AssetContent>().notNull(),
  generatorProvider: text("generator_provider").notNull(),
  version: integer("version").notNull(),
  approvedAt: text("approved_at"),
  approvedByEmail: text("approved_by_email"),
  updatedAt: text("updated_at").notNull(),
});

export const launchRecords = pgTable("launch_records", {
  id: text("id").primaryKey(),
  campaignId: text("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),
  assetId: text("asset_id").notNull(),
  channel: text("channel").notNull(),
  label: text("label").notNull(),
  budget: integer("budget").notNull(),
  externalSimId: text("external_sim_id").notNull(),
  simulatedUrl: text("simulated_url").notNull(),
  status: text("status").$type<"live_simulated">().notNull(),
  launchedAt: text("launched_at").notNull(),
});

export const auditLogs = pgTable("audit_logs", {
  id: text("id").primaryKey(),
  campaignId: text("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),
  actorId: text("actor_id").notNull(),
  actorName: text("actor_name").notNull(),
  actorEmail: text("actor_email").notNull(),
  actorRole: text("actor_role").$type<UserRole>().notNull(),
  action: text("action").notNull(),
  entityType: text("entity_type")
    .$type<"campaign" | "plan" | "asset" | "launch">()
    .notNull(),
  entityId: text("entity_id").notNull(),
  summary: text("summary").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().notNull(),
  createdAt: text("created_at").notNull(),
});
