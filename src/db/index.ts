import { DEMO_USERS } from "@/lib/auth";
import { TemplateCampaignGenerator } from "@/lib/generator/template";
import { makeId } from "@/lib/utils";
import type { Campaign, CampaignBriefInput } from "@/types/domain";
import { FileCampaignStore, type CampaignStore } from "./file-store";
import { PostgresCampaignStore } from "./postgres-store";

let cachedStore: CampaignStore | null = null;
let seedAttempted = false;

export function getStore(): CampaignStore {
  if (cachedStore) return cachedStore;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl && databaseUrl.startsWith("postgres")) {
    cachedStore = new PostgresCampaignStore(databaseUrl);
  } else {
    cachedStore = new FileCampaignStore();
  }
  return cachedStore;
}

export function getStorageModeLabel(): string {
  return getStore().mode === "postgres" ? "Neon Postgres" : "Local File Store";
}

export async function ensureSeedData(store: CampaignStore = getStore()): Promise<void> {
  if (seedAttempted && store === cachedStore) return;
  seedAttempted = true;

  const existing = await store.listCampaigns();
  if (existing.length > 0) return;

  const maya = DEMO_USERS[0];
  const generator = new TemplateCampaignGenerator();
  const now = new Date();
  const earlier = new Date(now.getTime() - 1000 * 60 * 42).toISOString();
  const nowIso = now.toISOString();

  const sampleBrief: CampaignBriefInput = {
    eventType: "Webinar",
    program: "Online MBA",
    title: "Online MBA Executive Webinar",
    eventDateTime: "2027-01-14T18:30",
    timezone: "ET",
    audience: "Working professionals with 3–7 years of experience",
    registrationGoal: 110,
    paidBudget: 4000,
  };

  const campaignId = "cmp_mba_webinar_seed";
  const recs = await generator.generateRecommendations(sampleBrief);

  const campaign: Campaign = {
    id: campaignId,
    ...sampleBrief,
    status: "plan_ready",
    planApprovedAt: null,
    planApprovedByEmail: null,
    launchedAt: null,
    launchedByEmail: null,
    createdByEmail: maya.email,
    createdAt: earlier,
    updatedAt: nowIso,
  };

  await store.createCampaign(
    campaign,
    recs.map((r) => ({
      ...r,
      id: makeId("rec"),
      campaignId,
    })),
    {
      id: makeId("aud"),
      campaignId,
      actorId: maya.id,
      actorName: maya.name,
      actorEmail: maya.email,
      actorRole: maya.role,
      action: "campaign.created",
      entityType: "campaign",
      entityId: campaignId,
      summary: `Created brief "${sampleBrief.title}" with ${recs.length} channel options`,
      details: {
        program: sampleBrief.program,
        paidBudget: sampleBrief.paidBudget,
        registrationGoal: sampleBrief.registrationGoal,
      },
      createdAt: earlier,
    }
  );
}
