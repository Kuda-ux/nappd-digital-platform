import { getDb } from "@/db";
import {
  thematicAreas,
  impactStats,
  leadershipProfiles,
  partners,
} from "@/db/schema";
import { asc } from "drizzle-orm";
import { SiteContentManager } from "./site-content-manager";
import { PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function SiteContentPage() {
  const db = getDb();
  const [areas, stats, leaders, partnerRows] = await Promise.all([
    db.select().from(thematicAreas).orderBy(asc(thematicAreas.sortOrder), asc(thematicAreas.name)),
    db.select().from(impactStats).orderBy(asc(impactStats.sortOrder), asc(impactStats.label)),
    db.select().from(leadershipProfiles).orderBy(asc(leadershipProfiles.order), asc(leadershipProfiles.name)),
    db.select().from(partners).orderBy(asc(partners.sortOrder), asc(partners.name)),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Website Content"
        description="Manage the structured content shown across the public website — areas of work, impact statistics, leadership profiles and partners."
      />
      <SiteContentManager
        areas={areas}
        stats={stats}
        leaders={leaders}
        partners={partnerRows}
      />
    </div>
  );
}
