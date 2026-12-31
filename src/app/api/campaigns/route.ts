import { NextResponse } from "next/server";
import { getCampaignService, handleServiceError } from "@/lib/api-helpers";
import { requireMarketingUser } from "@/lib/auth";
import { CampaignBriefInputSchema } from "@/types/domain";

export async function GET() {
  const auth = await requireMarketingUser();
  if (!auth.ok) return auth.response;

  try {
    const { store } = await getCampaignService();
    const campaigns = await store.listCampaigns();
    return NextResponse.json({ campaigns });
  } catch (error) {
    return handleServiceError(error);
  }
}

export async function POST(request: Request) {
  const auth = await requireMarketingUser();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const parsed = CampaignBriefInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid campaign brief.",
          code: "VALIDATION_ERROR",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { service } = await getCampaignService();
    const campaign = await service.createCampaignFromBrief(
      auth.user,
      parsed.data
    );
    return NextResponse.json({ campaign }, { status: 201 });
  } catch (error) {
    return handleServiceError(error);
  }
}
