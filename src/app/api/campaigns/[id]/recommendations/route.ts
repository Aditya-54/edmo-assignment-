import { NextResponse } from "next/server";
import { getCampaignService, handleServiceError } from "@/lib/api-helpers";
import { requireMarketingUser } from "@/lib/auth";
import { RecommendationUpdateSchema } from "@/types/domain";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMarketingUser();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = RecommendationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid recommendation updates.",
          code: "VALIDATION_ERROR",
          issues: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { service } = await getCampaignService();
    const campaign = await service.updateRecommendations(
      auth.user,
      id,
      parsed.data
    );
    return NextResponse.json({ campaign });
  } catch (error) {
    return handleServiceError(error);
  }
}
