import type { CampaignStore } from "@/db/file-store";
import { runComplianceChecks } from "@/lib/compliance/checks";
import { calculateSpamScore } from "@/lib/compliance/spam-score";
import { calculateEstimatedRegistrations } from "@/lib/cpr";
import type { CampaignGenerator } from "@/lib/generator/types";
import { makeId } from "@/lib/utils";
import type {
  AssetContent,
  AuditLogEntry,
  Campaign,
  CampaignAsset,
  CampaignBriefInput,
  CampaignDetail,
  ComplianceIssue,
  LaunchRecord,
  RecommendationUpdateInput,
  SessionUser,
} from "@/types/domain";

export class ServiceError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function buildAudit(
  campaignId: string,
  user: SessionUser,
  action: string,
  entityType: AuditLogEntry["entityType"],
  entityId: string,
  summary: string,
  details: Record<string, unknown> = {}
): AuditLogEntry {
  return {
    id: makeId("aud"),
    campaignId,
    actorId: user.id,
    actorName: user.name,
    actorEmail: user.email,
    actorRole: user.role,
    action,
    entityType,
    entityId,
    summary,
    details,
    createdAt: new Date().toISOString(),
  };
}

function assertMarketing(user: SessionUser) {
  if (user.role !== "marketing") {
    throw new ServiceError(
      403,
      "FORBIDDEN_ROLE",
      "Access denied. Admissions Advisors cannot use the Campaign Planner."
    );
  }
}

export class CampaignService {
  constructor(
    private readonly store: CampaignStore,
    private readonly generator: CampaignGenerator
  ) {}

  async createCampaignFromBrief(
    user: SessionUser,
    brief: CampaignBriefInput
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const now = new Date().toISOString();
    const campaignId = makeId("cmp");
    const generatedRecs = await this.generator.generateRecommendations(brief);

    const campaign: Campaign = {
      id: campaignId,
      ...brief,
      status: "plan_ready",
      planApprovedAt: null,
      planApprovedByEmail: null,
      launchedAt: null,
      launchedByEmail: null,
      createdByEmail: user.email,
      createdAt: now,
      updatedAt: now,
    };

    const recommendations = generatedRecs.map((r) => ({
      ...r,
      id: makeId("rec"),
      campaignId,
    }));

    const audit = buildAudit(
      campaignId,
      user,
      "campaign.created",
      "campaign",
      campaignId,
      `Created brief "${brief.title}" with ${recommendations.length} recommended channels`,
      {
        eventType: brief.eventType,
        program: brief.program,
        paidBudget: brief.paidBudget,
        registrationGoal: brief.registrationGoal,
        provider: this.generator.providerName,
      }
    );

    return this.store.createCampaign(campaign, recommendations, audit);
  }

  async updateRecommendations(
    user: SessionUser,
    campaignId: string,
    input: RecommendationUpdateInput
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const detail = await this.store.getCampaignDetail(campaignId);
    if (!detail) {
      throw new ServiceError(404, "NOT_FOUND", "Campaign not found.");
    }
    if (detail.status === "launched") {
      throw new ServiceError(
        409,
        "CAMPAIGN_LAUNCHED",
        "Launched campaigns are locked and cannot be edited."
      );
    }

    const patchMap = new Map(input.recommendations.map((r) => [r.id, r]));
    const updatedRecs = detail.recommendations.map((rec) => {
      const patch = patchMap.get(rec.id);
      if (!patch) return rec;
      const nextBudget = rec.isPaid ? Math.max(0, Math.round(patch.budget)) : 0;
      return {
        ...rec,
        selected: patch.selected,
        budget: nextBudget,
        estimatedRegistrations: calculateEstimatedRegistrations(
          nextBudget,
          rec.costPerRegistration,
          rec.isPaid
        ),
      };
    });

    const now = new Date().toISOString();
    const updatedCampaign: Campaign = {
      ...detail,
      status: detail.status === "plan_approved" ? "plan_ready" : detail.status,
      planApprovedAt:
        detail.status === "plan_approved" ? null : detail.planApprovedAt,
      planApprovedByEmail:
        detail.status === "plan_approved" ? null : detail.planApprovedByEmail,
      updatedAt: now,
    };

    const selectedRecs = updatedRecs.filter((r) => r.selected);
    const totalBudget = selectedRecs.reduce((s, r) => s + r.budget, 0);

    await this.store.replaceRecommendations(campaignId, updatedRecs);
    await this.store.updateCampaign(updatedCampaign);
    await this.store.appendAuditLog(
      buildAudit(
        campaignId,
        user,
        "plan.edited",
        "plan",
        campaignId,
        `Updated campaign plan (${selectedRecs.length} selected, $${totalBudget.toLocaleString()} total)`,
        {
          selectedChannels: selectedRecs.map((r) => r.channel),
          selectedTotalBudget: totalBudget,
        }
      )
    );

    const refreshed = await this.store.getCampaignDetail(campaignId);
    return refreshed!;
  }

  async approvePlan(
    user: SessionUser,
    campaignId: string
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const detail = await this.store.getCampaignDetail(campaignId);
    if (!detail) {
      throw new ServiceError(404, "NOT_FOUND", "Campaign not found.");
    }
    if (detail.status === "launched") {
      throw new ServiceError(
        409,
        "CAMPAIGN_LAUNCHED",
        "Campaign is already launched."
      );
    }

    const selected = detail.recommendations.filter((r) => r.selected);
    if (selected.length === 0) {
      throw new ServiceError(
        422,
        "NO_CHANNELS_SELECTED",
        "Select at least one campaign channel before approving the plan."
      );
    }

    const now = new Date().toISOString();
    const updatedCampaign: Campaign = {
      ...detail,
      status: detail.assets.length > 0 ? "drafts_ready" : "plan_approved",
      planApprovedAt: now,
      planApprovedByEmail: user.email,
      updatedAt: now,
    };

    await this.store.updateCampaign(updatedCampaign);
    await this.store.appendAuditLog(
      buildAudit(
        campaignId,
        user,
        "plan.approved",
        "plan",
        campaignId,
        `Approved campaign plan with ${selected.length} channel${selected.length === 1 ? "" : "s"}`,
        {
          channels: selected.map((r) => ({
            channel: r.channel,
            budget: r.budget,
            estimatedRegistrations: r.estimatedRegistrations,
          })),
          totalBudget: selected.reduce((s, r) => s + r.budget, 0),
          totalEstRegs: selected.reduce((s, r) => s + r.estimatedRegistrations, 0),
        }
      )
    );

    return (await this.store.getCampaignDetail(campaignId))!;
  }

  async generateDraftAssets(
    user: SessionUser,
    campaignId: string
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const detail = await this.store.getCampaignDetail(campaignId);
    if (!detail) {
      throw new ServiceError(404, "NOT_FOUND", "Campaign not found.");
    }
    if (detail.status === "launched") {
      throw new ServiceError(
        409,
        "CAMPAIGN_LAUNCHED",
        "Cannot regenerate drafts for a launched campaign."
      );
    }
    if (!detail.planApprovedAt) {
      throw new ServiceError(
        409,
        "PLAN_NOT_APPROVED",
        "Approve the campaign plan before generating asset drafts."
      );
    }

    const selectedRecs = detail.recommendations.filter((r) => r.selected);
    if (selectedRecs.length === 0) {
      throw new ServiceError(
        422,
        "NO_CHANNELS_SELECTED",
        "No selected channels found for draft generation."
      );
    }

    const brief: CampaignBriefInput = {
      eventType: detail.eventType,
      program: detail.program,
      title: detail.title,
      eventDateTime: detail.eventDateTime,
      timezone: detail.timezone,
      audience: detail.audience,
      registrationGoal: detail.registrationGoal,
      paidBudget: detail.paidBudget,
    };

    const now = new Date().toISOString();
    const assets: CampaignAsset[] = [];

    for (const rec of selectedRecs) {
      const generated = this.generator.generateAssetDraftWithMeta
        ? await this.generator.generateAssetDraftWithMeta({
            brief,
            assetType: "ad_copy",
            channel: rec.channel,
          })
        : {
            content: await this.generator.generateAssetDraft({
              brief,
              assetType: "ad_copy",
              channel: rec.channel,
            }),
            providerUsed: this.generator.providerName,
          };
      assets.push({
        id: makeId("ast"),
        campaignId,
        recommendationId: rec.id,
        type: "ad_copy",
        channel: rec.channel,
        title: `${rec.label} Ad Copy`,
        status: "draft",
        content: generated.content,
        generatorProvider: generated.providerUsed,
        version: 1,
        approvedAt: null,
        approvedByEmail: null,
        updatedAt: now,
      });
    }

    const landingGenerated = this.generator.generateAssetDraftWithMeta
      ? await this.generator.generateAssetDraftWithMeta({
          brief,
          assetType: "landing_page",
        })
      : {
          content: await this.generator.generateAssetDraft({
            brief,
            assetType: "landing_page",
          }),
          providerUsed: this.generator.providerName,
        };
    assets.push({
      id: makeId("ast"),
      campaignId,
      recommendationId: null,
      type: "landing_page",
      channel: null,
      title: "Event Landing Page",
      status: "draft",
      content: landingGenerated.content,
      generatorProvider: landingGenerated.providerUsed,
      version: 1,
      approvedAt: null,
      approvedByEmail: null,
      updatedAt: now,
    });

    const formGenerated = this.generator.generateAssetDraftWithMeta
      ? await this.generator.generateAssetDraftWithMeta({
          brief,
          assetType: "registration_form",
        })
      : {
          content: await this.generator.generateAssetDraft({
            brief,
            assetType: "registration_form",
          }),
          providerUsed: this.generator.providerName,
        };
    assets.push({
      id: makeId("ast"),
      campaignId,
      recommendationId: null,
      type: "registration_form",
      channel: null,
      title: "Registration Form",
      status: "draft",
      content: formGenerated.content,
      generatorProvider: formGenerated.providerUsed,
      version: 1,
      approvedAt: null,
      approvedByEmail: null,
      updatedAt: now,
    });

    await this.store.replaceAssetsForCampaign(campaignId, assets);
    await this.store.updateCampaign({
      ...detail,
      status: "drafts_ready",
      updatedAt: now,
    });
    await this.store.appendAuditLog(
      buildAudit(
        campaignId,
        user,
        "assets.generated",
        "asset",
        campaignId,
        `Generated ${assets.length} drafts (${selectedRecs.length} ad assets, 1 landing page, 1 registration form)`,
        { provider: this.generator.providerName, assetCount: assets.length }
      )
    );

    return (await this.store.getCampaignDetail(campaignId))!;
  }

  async editAsset(
    user: SessionUser,
    campaignId: string,
    assetId: string,
    content: AssetContent
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const detail = await this.store.getCampaignDetail(campaignId);
    if (!detail) {
      throw new ServiceError(404, "NOT_FOUND", "Campaign not found.");
    }
    if (detail.status === "launched") {
      throw new ServiceError(
        409,
        "CAMPAIGN_LAUNCHED",
        "Launched campaign assets are locked and cannot be edited."
      );
    }

    const asset = detail.assets.find((a) => a.id === assetId);
    if (!asset) {
      throw new ServiceError(404, "ASSET_NOT_FOUND", "Asset not found.");
    }
    if (content.kind !== asset.content.kind) {
      throw new ServiceError(
        400,
        "ASSET_KIND_MISMATCH",
        "Asset content type cannot be changed."
      );
    }

    const wasApproved = asset.status === "approved";
    const now = new Date().toISOString();
    const updatedAsset: CampaignAsset = {
      ...asset,
      content,
      status: "draft", // Always reset approval on edit!
      version: asset.version + 1,
      approvedAt: null,
      approvedByEmail: null,
      updatedAt: now,
    };

    await this.store.updateAsset(updatedAsset);
    await this.store.updateCampaign({ ...detail, updatedAt: now });
    await this.store.appendAuditLog(
      buildAudit(
        campaignId,
        user,
        "asset.edited",
        "asset",
        assetId,
        wasApproved
          ? `Edited "${asset.title}" (v${updatedAsset.version}) — approval reset to draft`
          : `Edited "${asset.title}" (v${updatedAsset.version})`,
        {
          assetTitle: asset.title,
          wasApproved,
          version: updatedAsset.version,
          spamScore: calculateSpamScore(content).score,
        }
      )
    );

    return (await this.store.getCampaignDetail(campaignId))!;
  }

  async regenerateAsset(
    user: SessionUser,
    campaignId: string,
    assetId: string
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const detail = await this.store.getCampaignDetail(campaignId);
    if (!detail) {
      throw new ServiceError(404, "NOT_FOUND", "Campaign not found.");
    }
    if (detail.status === "launched") {
      throw new ServiceError(
        409,
        "CAMPAIGN_LAUNCHED",
        "Launched campaign assets cannot be regenerated."
      );
    }

    const asset = detail.assets.find((a) => a.id === assetId);
    if (!asset) {
      throw new ServiceError(404, "ASSET_NOT_FOUND", "Asset not found.");
    }

    const brief: CampaignBriefInput = {
      eventType: detail.eventType,
      program: detail.program,
      title: detail.title,
      eventDateTime: detail.eventDateTime,
      timezone: detail.timezone,
      audience: detail.audience,
      registrationGoal: detail.registrationGoal,
      paidBudget: detail.paidBudget,
    };

    const generated = this.generator.generateAssetDraftWithMeta
      ? await this.generator.generateAssetDraftWithMeta({
          brief,
          assetType: asset.type,
          channel: asset.channel ?? undefined,
          variantSeed: asset.version,
        })
      : {
          content: await this.generator.generateAssetDraft({
            brief,
            assetType: asset.type,
            channel: asset.channel ?? undefined,
            variantSeed: asset.version,
          }),
          providerUsed: this.generator.providerName,
        };

    const now = new Date().toISOString();
    const updatedAsset: CampaignAsset = {
      ...asset,
      content: generated.content,
      generatorProvider: generated.providerUsed,
      status: "draft",
      version: asset.version + 1,
      approvedAt: null,
      approvedByEmail: null,
      updatedAt: now,
    };

    await this.store.updateAsset(updatedAsset);
    await this.store.updateCampaign({ ...detail, updatedAt: now });
    await this.store.appendAuditLog(
      buildAudit(
        campaignId,
        user,
        "asset.regenerated",
        "asset",
        assetId,
        `Regenerated "${asset.title}" (v${updatedAsset.version}) via ${generated.providerUsed}`,
        {
          assetTitle: asset.title,
          provider: generated.providerUsed,
          version: updatedAsset.version,
        }
      )
    );

    return (await this.store.getCampaignDetail(campaignId))!;
  }

  async approveAsset(
    user: SessionUser,
    campaignId: string,
    assetId: string
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const detail = await this.store.getCampaignDetail(campaignId);
    if (!detail) {
      throw new ServiceError(404, "NOT_FOUND", "Campaign not found.");
    }
    if (detail.status === "launched") {
      throw new ServiceError(
        409,
        "CAMPAIGN_LAUNCHED",
        "Campaign is already launched."
      );
    }

    const asset = detail.assets.find((a) => a.id === assetId);
    if (!asset) {
      throw new ServiceError(404, "ASSET_NOT_FOUND", "Asset not found.");
    }

    const compliance = runComplianceChecks(asset.content);
    const spam = calculateSpamScore(asset.content);

    if (!compliance.passed) {
      await this.store.appendAuditLog(
        buildAudit(
          campaignId,
          user,
          "asset.approval_blocked",
          "asset",
          assetId,
          `Blocked approval of "${asset.title}" (${compliance.errors.length} compliance issue${compliance.errors.length === 1 ? "" : "s"})`,
          {
            codes: compliance.errors.map((e) => e.code),
            errors: compliance.errors,
          }
        )
      );

      throw new ServiceError(
        422,
        "COMPLIANCE_CHECK_FAILED",
        `Approval blocked: ${compliance.errors[0].message}`,
        {
          errors: compliance.errors,
          spam,
        }
      );
    }

    const now = new Date().toISOString();
    const updatedAsset: CampaignAsset = {
      ...asset,
      status: "approved",
      approvedAt: now,
      approvedByEmail: user.email,
      updatedAt: now,
    };

    await this.store.updateAsset(updatedAsset);
    await this.store.updateCampaign({ ...detail, updatedAt: now });
    await this.store.appendAuditLog(
      buildAudit(
        campaignId,
        user,
        "asset.approved",
        "asset",
        assetId,
        `Approved "${asset.title}" (v${asset.version}) · Spam risk: ${spam.level} (${spam.score}/10)`,
        {
          assetTitle: asset.title,
          version: asset.version,
          spamScore: spam.score,
          spamLevel: spam.level,
        }
      )
    );

    return (await this.store.getCampaignDetail(campaignId))!;
  }

  async launchCampaign(
    user: SessionUser,
    campaignId: string
  ): Promise<CampaignDetail> {
    assertMarketing(user);
    const detail = await this.store.getCampaignDetail(campaignId);
    if (!detail) {
      throw new ServiceError(404, "NOT_FOUND", "Campaign not found.");
    }
    if (detail.status === "launched") {
      throw new ServiceError(
        409,
        "ALREADY_LAUNCHED",
        "This campaign has already been launched."
      );
    }
    if (!detail.planApprovedAt) {
      throw new ServiceError(
        409,
        "PLAN_NOT_APPROVED",
        "Approve the campaign plan before launching."
      );
    }
    if (detail.assets.length === 0) {
      throw new ServiceError(
        409,
        "NO_ASSETS",
        "Generate and approve all campaign assets before launching."
      );
    }

    const unapproved = detail.assets.filter((a) => a.status !== "approved");
    if (unapproved.length > 0) {
      throw new ServiceError(
        409,
        "UNAPPROVED_ASSETS",
        `All assets must be approved before launch. Pending: ${unapproved
          .map((a) => a.title)
          .join(", ")}.`,
        { pendingAssets: unapproved.map((a) => ({ id: a.id, title: a.title })) }
      );
    }

    // Defense-in-depth: re-run Step 4 compliance checks on every asset at launch time.
    const launchViolations: Array<{ assetTitle: string; errors: ComplianceIssue[] }> = [];
    for (const asset of detail.assets) {
      const result = runComplianceChecks(asset.content);
      if (!result.passed) {
        launchViolations.push({ assetTitle: asset.title, errors: result.errors });
      }
    }
    if (launchViolations.length > 0) {
      throw new ServiceError(
        422,
        "COMPLIANCE_CHECK_FAILED",
        "Launch blocked because one or more assets failed compliance checks.",
        { launchViolations }
      );
    }

    const now = new Date().toISOString();
    const recMap = new Map(detail.recommendations.map((r) => [r.id, r]));

    const launchRecords: LaunchRecord[] = detail.assets.map((asset) => {
      const rec = asset.recommendationId
        ? recMap.get(asset.recommendationId)
        : undefined;
      const channelSlug = asset.channel ?? asset.type;
      const simId = `sim-${channelSlug.replace(/_/g, "-")}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;
      return {
        id: makeId("lnch"),
        campaignId,
        assetId: asset.id,
        channel: channelSlug,
        label: asset.title,
        budget: rec?.budget ?? 0,
        externalSimId: simId,
        simulatedUrl:
          asset.type === "landing_page"
            ? `https://connected.example.edu/events/${campaignId}`
            : asset.type === "registration_form"
              ? `https://connected.example.edu/register/${campaignId}`
              : `https://ads.example.edu/${channelSlug}/${simId}`,
        status: "live_simulated",
        launchedAt: now,
      };
    });

    await this.store.saveLaunchRecords(launchRecords);
    await this.store.updateCampaign({
      ...detail,
      status: "launched",
      launchedAt: now,
      launchedByEmail: user.email,
      updatedAt: now,
    });
    await this.store.appendAuditLog(
      buildAudit(
        campaignId,
        user,
        "campaign.launched",
        "launch",
        campaignId,
        `Launched campaign "${detail.title}" (simulated) — ${launchRecords.length} assets live`,
        {
          assetCount: launchRecords.length,
          channels: launchRecords.map((r) => r.channel),
        }
      )
    );

    return (await this.store.getCampaignDetail(campaignId))!;
  }
}
