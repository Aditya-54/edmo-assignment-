import { notFound, redirect } from "next/navigation";
import { AccessRestricted } from "@/components/AccessRestricted";
import { CampaignStudio } from "@/components/studio/CampaignStudio";
import { ensureSeedData, getStore } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { getActiveProviderLabel } from "@/lib/generator";

export const dynamic = "force-dynamic";

export default async function CampaignDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/");
  }

  if (user.role !== "marketing") {
    return (
      <AccessRestricted user={user} providerLabel={getActiveProviderLabel()} />
    );
  }

  const { id } = await props.params;
  const store = getStore();
  await ensureSeedData(store);
  const detail = await store.getCampaignDetail(id);

  if (!detail) {
    notFound();
  }

  return (
    <CampaignStudio
      user={user}
      initialCampaign={detail}
      providerLabel={getActiveProviderLabel()}
    />
  );
}
