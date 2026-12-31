import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, describe, expect, it } from "vitest";
import { FileCampaignStore } from "@/db/file-store";
import {
  authorizeMarketingUser,
  createSessionToken,
  DEMO_USERS,
  verifySessionToken,
} from "@/lib/auth";
import { TemplateCampaignGenerator } from "@/lib/generator/template";
import { parseBriefSentence } from "@/lib/quick-fill";
import { CampaignService, ServiceError } from "@/lib/service";
import type { CampaignBriefInput } from "@/types/domain";

const tempDirs: string[] = [];

function createTestHarness() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edmo-test-"));
  tempDirs.push(dir);
  const store = new FileCampaignStore(path.join(dir, "store.json"));
  const service = new CampaignService(store, new TemplateCampaignGenerator());
  const marketing = DEMO_USERS.find((u) => u.role === "marketing")!;
  const advisor = DEMO_USERS.find((u) => u.role === "admissions_advisor")!;
  return { store, service, marketing, advisor };
}

const BRIEF: CampaignBriefInput = {
  eventType: "Webinar",
  program: "Online MBA",
  title: "Online MBA Executive Webinar",
  eventDateTime: "2027-01-14T18:30",
  timezone: "ET",
  audience: "Working professionals",
  registrationGoal: 100,
  paidBudget: 4000,
};

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("Approval gates, state machine, RBAC, and audit log", () => {
  it("blocks admissions_advisor (403) and unauthenticated callers (401) at API auth layer", () => {
    const advisor = DEMO_USERS.find((u) => u.role === "admissions_advisor")!;
    const marketing = DEMO_USERS.find((u) => u.role === "marketing")!;

    const unauth = authorizeMarketingUser(null);
    expect(unauth.ok).toBe(false);
    if (!unauth.ok) expect(unauth.response.status).toBe(401);

    const forbidden = authorizeMarketingUser(advisor);
    expect(forbidden.ok).toBe(false);
    if (!forbidden.ok) expect(forbidden.response.status).toBe(403);

    const allowed = authorizeMarketingUser(marketing);
    expect(allowed.ok).toBe(true);

    const token = createSessionToken(marketing);
    expect(verifySessionToken(token)?.email).toBe(marketing.email);
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("blocks admissions_advisor inside CampaignService (defense-in-depth)", async () => {
    const { service, advisor } = createTestHarness();
    await expect(service.createCampaignFromBrief(advisor, BRIEF)).rejects.toMatchObject({
      status: 403,
      code: "FORBIDDEN_ROLE",
    });
  });

  it("blocks draft generation before plan is approved and blocks approving empty plan", async () => {
    const { service, marketing } = createTestHarness();
    const created = await service.createCampaignFromBrief(marketing, BRIEF);

    await expect(
      service.generateDraftAssets(marketing, created.id)
    ).rejects.toMatchObject({
      status: 409,
      code: "PLAN_NOT_APPROVED",
    });

    await service.updateRecommendations(marketing, created.id, {
      recommendations: created.recommendations.map((r) => ({
        id: r.id,
        selected: false,
        budget: r.budget,
      })),
    });

    await expect(service.approvePlan(marketing, created.id)).rejects.toMatchObject({
      status: 422,
      code: "NO_CHANNELS_SELECTED",
    });
  });

  it("blocks asset approval when edited content violates compliance checks and logs attempt", async () => {
    const { store, service, marketing } = createTestHarness();
    const created = await service.createCampaignFromBrief(marketing, BRIEF);
    await service.approvePlan(marketing, created.id);
    const withDrafts = await service.generateDraftAssets(marketing, created.id);

    const googleAsset = withDrafts.assets.find((a) => a.channel === "google_search")!;
    await service.editAsset(marketing, created.id, googleAsset.id, {
      kind: "ad_copy",
      channel: "google_search",
      headline: "Guaranteed admission to MBA now!!", // >30 chars + prohibited claim
      description: "Short description.",
      cta: "Apply",
      displayUrl: "connected.example.edu",
    });

    await expect(
      service.approveAsset(marketing, created.id, googleAsset.id)
    ).rejects.toMatchObject({
      status: 422,
      code: "COMPLIANCE_CHECK_FAILED",
    });

    const reloaded = await store.getCampaignDetail(created.id);
    expect(reloaded?.assets.find((a) => a.id === googleAsset.id)?.status).toBe("draft");
    expect(
      reloaded?.auditLogs.some((l) => l.action === "asset.approval_blocked")
    ).toBe(true);
  });

  it("blocks launch until all assets approved, resets approval on edit, and prevents double-launch", async () => {
    const { service, marketing, store } = createTestHarness();
    const created = await service.createCampaignFromBrief(marketing, BRIEF);
    await service.approvePlan(marketing, created.id);
    const withDrafts = await service.generateDraftAssets(marketing, created.id);

    for (let i = 0; i < withDrafts.assets.length - 1; i++) {
      await service.approveAsset(marketing, created.id, withDrafts.assets[i].id);
    }
    await expect(service.launchCampaign(marketing, created.id)).rejects.toMatchObject({
      status: 409,
      code: "UNAPPROVED_ASSETS",
    });

    const first = withDrafts.assets[0];
    await service.editAsset(marketing, created.id, first.id, first.content);
    const afterEdit = await store.getCampaignDetail(created.id);
    expect(afterEdit?.assets.find((a) => a.id === first.id)?.status).toBe("draft");

    await service.approveAsset(marketing, created.id, first.id);
    await service.approveAsset(
      marketing,
      created.id,
      withDrafts.assets[withDrafts.assets.length - 1].id
    );

    const launched = await service.launchCampaign(marketing, created.id);
    expect(launched.status).toBe("launched");
    expect(launched.launchRecords.length).toBe(withDrafts.assets.length);

    try {
      await service.launchCampaign(marketing, created.id);
      expect.unreachable("Should have thrown on double launch");
    } catch (err) {
      expect(err).toBeInstanceOf(ServiceError);
      expect((err as ServiceError).status).toBe(409);
      expect((err as ServiceError).code).toBe("ALREADY_LAUNCHED");
    }

    const actions = launched.auditLogs.map((l) => l.action);
    expect(actions).toContain("plan.approved");
    expect(actions).toContain("asset.edited");
    expect(actions).toContain("asset.approved");
    expect(actions).toContain("campaign.launched");
    for (const log of launched.auditLogs) {
      expect(log.actorEmail).toBe(marketing.email);
      expect(log.createdAt.length).toBeGreaterThan(10);
    }
  });

  it("parses plain-language brief sentences offline for quick-fill", () => {
    const parsed = parseBriefSentence(
      "Plan a webinar for the Online MBA on Jan 14 with $4,000 for 120 registrations"
    );
    expect(parsed.eventType).toBe("Webinar");
    expect(parsed.program).toBe("Online MBA");
    expect(parsed.paidBudget).toBe(4000);
    expect(parsed.registrationGoal).toBe(120);
    expect(parsed.eventDateTime).toContain("-01-14T");

    const msParsed = parseBriefSentence(
      "Plan a webinar for the MS in Data Science on Feb 18 with $3,500 for 95 registrations"
    );
    expect(msParsed.program).toBe("MS in Data Science");
    expect(msParsed.title).toBe("MS in Data Science Webinar");
  });
});
