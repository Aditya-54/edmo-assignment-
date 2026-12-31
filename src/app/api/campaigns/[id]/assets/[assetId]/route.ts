import { NextResponse } from "next/server";
import { getCampaignService, handleServiceError } from "@/lib/api-helpers";
import { requireMarketingUser } from "@/lib/auth";
import { AssetContentSchema } from "@/types/domain";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; assetId: string }> }
) {
  const auth = await requireMarketingUser();
  if (!auth.ok) return auth.response;

  try {
    const { id, assetId } = await context.params;
    const body = (await request.json()) as { content?: unknown };
    const parsed = AssetContentSchema.safeParse(body.content);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid asset content payload.",
          code: "VALIDATION_ERROR",
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { service } = await getCampaignService();
    const campaign = await service.editAsset(
      auth.user,
      id,
      assetId,
      parsed.data
    );
    return NextResponse.json({ campaign });
  } catch (error) {
    return handleServiceError(error);
  }
}
