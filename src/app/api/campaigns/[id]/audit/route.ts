import { NextResponse } from "next/server";
import { getCampaignService, handleServiceError } from "@/lib/api-helpers";
import { requireMarketingUser } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireMarketingUser();
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const { store } = await getCampaignService();
    const logs = await store.getAuditLogs(id);
    return NextResponse.json({ auditLogs: logs });
  } catch (error) {
    return handleServiceError(error);
  }
}
