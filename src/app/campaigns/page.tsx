import { redirect } from "next/navigation";
import { AccessRestricted } from "@/components/AccessRestricted";
import { CampaignsDashboard } from "@/components/CampaignsDashboard";
import { ensureSeedData, getStorageModeLabel, getStore } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { getActiveProviderLabel } from "@/lib/generator";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }

  if (user.role !== "marketing") {
    return (
      <AccessRestricted user={user} providerLabel={getActiveProviderLabel()} />
    );
  }

  const store = getStore();
  await ensureSeedData(store);
  const campaigns = await store.listCampaigns();

  return (
    <CampaignsDashboard
      user={user}
      initialCampaigns={campaigns}
      providerLabel={getActiveProviderLabel()}
      storageLabel={getStorageModeLabel()}
    />
  );
}
