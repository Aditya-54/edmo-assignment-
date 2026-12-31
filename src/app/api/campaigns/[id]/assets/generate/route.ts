import { NextResponse } from "next/server";
import { getCampaignService, handleServiceError } from "@/lib/api-helpers";
import { requireMarketingUser } from "@/lib/auth";

export const maxDuration = 60;

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMarketingUser();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const { service } = await getCampaignService();
    const campaign = await service.generateDraftAssets(auth.user, id);
    return NextResponse.json({ campaign });
  } catch (error) {
    return handleServiceError(error);
  }
}
