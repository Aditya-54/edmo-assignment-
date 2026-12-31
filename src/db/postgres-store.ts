import { neon } from "@neondatabase/serverless";
import { asc, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import type {
  AuditLogEntry,
  Campaign,
  CampaignAsset,
  CampaignDetail,
  CampaignRecommendation,
  LaunchRecord,
} from "@/types/domain";
import type { CampaignStore } from "./file-store";
import {
  auditLogs,
  campaignAssets,
  campaignRecommendations,
  campaigns,
  launchRecords,
} from "./schema";

export class PostgresCampaignStore implements CampaignStore {
  readonly mode = "postgres" as const;
  private readonly db;

  constructor(databaseUrl: string) {
    const sql = neon(databaseUrl);
    this.db = drizzle(sql);
  }

  async listCampaigns(): Promise<Campaign[]> {
    return this.db
      .select()
      .from(campaigns)
      .orderBy(desc(campaigns.updatedAt));
  }

  async getCampaignDetail(id: string): Promise<CampaignDetail | null> {
    const [campaign] = await this.db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, id));
    if (!campaign) return null;

    const [recs, assets, launches, logs] = await Promise.all([
      this.db
        .select()
        .from(campaignRecommendations)
        .where(eq(campaignRecommendations.campaignId, id))
        .orderBy(asc(campaignRecommendations.sortOrder)),
      this.db
        .select()
        .from(campaignAssets)
        .where(eq(campaignAssets.campaignId, id)),
      this.db
        .select()
        .from(launchRecords)
        .where(eq(launchRecords.campaignId, id)),
      this.db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.campaignId, id))
        .orderBy(desc(auditLogs.createdAt)),
    ]);

    return {
      ...campaign,
      recommendations: recs,
      assets,
      launchRecords: launches,
      auditLogs: logs,
    };
  }

  async createCampaign(
    campaign: Campaign,
    recommendations: CampaignRecommendation[],
    initialAudit: AuditLogEntry
  ): Promise<CampaignDetail> {
    await this.db.insert(campaigns).values(campaign);
    if (recommendations.length > 0) {
      await this.db.insert(campaignRecommendations).values(recommendations);
    }
    await this.db.insert(auditLogs).values(initialAudit);

    return {
      ...campaign,
      recommendations,
      assets: [],
      launchRecords: [],
      auditLogs: [initialAudit],
    };
  }

  async updateCampaign(campaign: Campaign): Promise<void> {
    await this.db
      .update(campaigns)
      .set({
        eventType: campaign.eventType,
        program: campaign.program,
        title: campaign.title,
        eventDateTime: campaign.eventDateTime,
        timezone: campaign.timezone,
        audience: campaign.audience,
        registrationGoal: campaign.registrationGoal,
        paidBudget: campaign.paidBudget,
        status: campaign.status,
        planApprovedAt: campaign.planApprovedAt,
        planApprovedByEmail: campaign.planApprovedByEmail,
        launchedAt: campaign.launchedAt,
        launchedByEmail: campaign.launchedByEmail,
        createdByEmail: campaign.createdByEmail,
        createdAt: campaign.createdAt,
        updatedAt: campaign.updatedAt,
      })
      .where(eq(campaigns.id, campaign.id));
  }

  async replaceRecommendations(
    campaignId: string,
    recommendations: CampaignRecommendation[]
  ): Promise<void> {
    await this.db
      .delete(campaignRecommendations)
      .where(eq(campaignRecommendations.campaignId, campaignId));
    if (recommendations.length > 0) {
      await this.db.insert(campaignRecommendations).values(recommendations);
    }
  }

  async replaceAssetsForCampaign(
    campaignId: string,
    assets: CampaignAsset[]
  ): Promise<void> {
    await this.db
      .delete(campaignAssets)
      .where(eq(campaignAssets.campaignId, campaignId));
    if (assets.length > 0) {
      await this.db.insert(campaignAssets).values(assets);
    }
  }

  async updateAsset(asset: CampaignAsset): Promise<void> {
    await this.db
      .update(campaignAssets)
      .set(asset)
      .where(eq(campaignAssets.id, asset.id));
  }

  async saveLaunchRecords(records: LaunchRecord[]): Promise<void> {
    if (records.length > 0) {
      await this.db.insert(launchRecords).values(records);
    }
  }

  async appendAuditLog(entry: AuditLogEntry): Promise<void> {
    await this.db.insert(auditLogs).values(entry);
  }

  async getAuditLogs(campaignId: string): Promise<AuditLogEntry[]> {
    return this.db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.campaignId, campaignId))
      .orderBy(desc(auditLogs.createdAt));
  }

  async getRecentActivity(limit = 5): Promise<AuditLogEntry[]> {
    return this.db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);
  }
}
