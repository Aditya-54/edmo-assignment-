import fs from "fs";
import path from "path";
import type {
  AuditLogEntry,
  Campaign,
  CampaignAsset,
  CampaignDetail,
  CampaignRecommendation,
  LaunchRecord,
} from "@/types/domain";

export interface CampaignStoreData {
  campaigns: Campaign[];
  recommendations: CampaignRecommendation[];
  assets: CampaignAsset[];
  launchRecords: LaunchRecord[];
  auditLogs: AuditLogEntry[];
}

export interface CampaignStore {
  readonly mode: "postgres" | "file";
  listCampaigns(): Promise<Campaign[]>;
  getCampaignDetail(id: string): Promise<CampaignDetail | null>;
  createCampaign(
    campaign: Campaign,
    recommendations: CampaignRecommendation[],
    initialAudit: AuditLogEntry
  ): Promise<CampaignDetail>;
  updateCampaign(campaign: Campaign): Promise<void>;
  replaceRecommendations(
    campaignId: string,
    recommendations: CampaignRecommendation[]
  ): Promise<void>;
  replaceAssetsForCampaign(
    campaignId: string,
    assets: CampaignAsset[]
  ): Promise<void>;
  updateAsset(asset: CampaignAsset): Promise<void>;
  saveLaunchRecords(records: LaunchRecord[]): Promise<void>;
  appendAuditLog(entry: AuditLogEntry): Promise<void>;
  getAuditLogs(campaignId: string): Promise<AuditLogEntry[]>;
  getRecentActivity(limit?: number): Promise<AuditLogEntry[]>;
}

const EMPTY_DATA: CampaignStoreData = {
  campaigns: [],
  recommendations: [],
  assets: [],
  launchRecords: [],
  auditLogs: [],
};

export class FileCampaignStore implements CampaignStore {
  readonly mode = "file" as const;
  private readonly filePath: string;

  constructor(customPath?: string) {
    this.filePath =
      customPath ??
      path.join(process.cwd(), "data", "edmo-store.json");
  }

  private ensureDir() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private read(): CampaignStoreData {
    try {
      if (!fs.existsSync(this.filePath)) {
        return structuredClone(EMPTY_DATA);
      }
      const raw = fs.readFileSync(this.filePath, "utf8");
      if (!raw.trim()) return structuredClone(EMPTY_DATA);
      const parsed = JSON.parse(raw) as Partial<CampaignStoreData>;
      return {
        campaigns: parsed.campaigns ?? [],
        recommendations: parsed.recommendations ?? [],
        assets: parsed.assets ?? [],
        launchRecords: parsed.launchRecords ?? [],
        auditLogs: parsed.auditLogs ?? [],
      };
    } catch {
      return structuredClone(EMPTY_DATA);
    }
  }

  private write(data: CampaignStoreData) {
    this.ensureDir();
    const tmpPath = `${this.filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmpPath, this.filePath);
  }

  async listCampaigns(): Promise<Campaign[]> {
    const data = this.read();
    return [...data.campaigns].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  async getCampaignDetail(id: string): Promise<CampaignDetail | null> {
    const data = this.read();
    const campaign = data.campaigns.find((c) => c.id === id);
    if (!campaign) return null;

    return {
      ...campaign,
      recommendations: data.recommendations
        .filter((r) => r.campaignId === id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
      assets: data.assets.filter((a) => a.campaignId === id),
      launchRecords: data.launchRecords.filter((l) => l.campaignId === id),
      auditLogs: data.auditLogs
        .filter((log) => log.campaignId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  }

  async createCampaign(
    campaign: Campaign,
    recommendations: CampaignRecommendation[],
    initialAudit: AuditLogEntry
  ): Promise<CampaignDetail> {
    const data = this.read();
    data.campaigns.push(campaign);
    data.recommendations.push(...recommendations);
    data.auditLogs.push(initialAudit);
    this.write(data);

    return {
      ...campaign,
      recommendations: [...recommendations].sort(
        (a, b) => a.sortOrder - b.sortOrder
      ),
      assets: [],
      launchRecords: [],
      auditLogs: [initialAudit],
    };
  }

  async updateCampaign(campaign: Campaign): Promise<void> {
    const data = this.read();
    const idx = data.campaigns.findIndex((c) => c.id === campaign.id);
    if (idx !== -1) {
      data.campaigns[idx] = campaign;
      this.write(data);
    }
  }

  async replaceRecommendations(
    campaignId: string,
    recommendations: CampaignRecommendation[]
  ): Promise<void> {
    const data = this.read();
    data.recommendations = [
      ...data.recommendations.filter((r) => r.campaignId !== campaignId),
      ...recommendations,
    ];
    this.write(data);
  }

  async replaceAssetsForCampaign(
    campaignId: string,
    assets: CampaignAsset[]
  ): Promise<void> {
    const data = this.read();
    data.assets = [
      ...data.assets.filter((a) => a.campaignId !== campaignId),
      ...assets,
    ];
    this.write(data);
  }

  async updateAsset(asset: CampaignAsset): Promise<void> {
    const data = this.read();
    const idx = data.assets.findIndex((a) => a.id === asset.id);
    if (idx !== -1) {
      data.assets[idx] = asset;
      this.write(data);
    }
  }

  async saveLaunchRecords(records: LaunchRecord[]): Promise<void> {
    const data = this.read();
    data.launchRecords.push(...records);
    this.write(data);
  }

  async appendAuditLog(entry: AuditLogEntry): Promise<void> {
    const data = this.read();
    data.auditLogs.push(entry);
    this.write(data);
  }

  async getAuditLogs(campaignId: string): Promise<AuditLogEntry[]> {
    const data = this.read();
    return data.auditLogs
      .filter((l) => l.campaignId === campaignId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getRecentActivity(limit = 5): Promise<AuditLogEntry[]> {
    const data = this.read();
    return [...data.auditLogs]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }
}
