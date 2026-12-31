import { NextResponse } from "next/server";
import { getCampaignService, handleServiceError } from "@/lib/api-helpers";
import { requireMarketingUser } from "@/lib/auth";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string; assetId: string }> }
) {
  const auth = await requireMarketingUser();
  if (!auth.ok) return auth.response;

  try {
    const { id, assetId } = await context.params;
    const { service } = await getCampaignService();
    const campaign = await service.regenerateAsset(auth.user, id, assetId);
    return NextResponse.json({ campaign });
  } catch (error) {
    return handleServiceError(error);
  }
}
