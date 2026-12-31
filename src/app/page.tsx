import { getCurrentUser } from "@/lib/auth";
import { getActiveProviderLabel } from "@/lib/generator";
import { LandingHero } from "@/components/LandingHero";

export default async function HomePage() {
  const user = await getCurrentUser();
  return (
    <LandingHero
      currentUser={user}
      providerLabel={getActiveProviderLabel()}
    />
  );
}
