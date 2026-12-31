import { NextResponse } from "next/server";
import { ensureSeedData, getStore } from "@/db";
import { getCampaignGenerator } from "@/lib/generator";
import { CampaignService, ServiceError } from "@/lib/service";

export async function getCampaignService() {
  const store = getStore();
  await ensureSeedData(store);
  return {
    store,
    service: new CampaignService(store, getCampaignGenerator()),
  };
}

export function handleServiceError(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        ...(error.details ?? {}),
      },
      { status: error.status }
    );
  }
  console.error("Unhandled API error:", error);
  return NextResponse.json(
    { error: "Internal server error", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
