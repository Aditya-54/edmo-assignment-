import { ensureSeedData, getStore } from "./index";

async function main() {
  const store = getStore();
  console.log(`Seeding EDMO 360 database (${store.mode} mode)...`);
  await ensureSeedData(store);
  const campaigns = await store.listCampaigns();
  console.log(`Done. Campaigns present: ${campaigns.length}`);
  for (const c of campaigns) {
    console.log(` - ${c.id}: ${c.title} [${c.status}]`);
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
