import { getDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { asc } from "drizzle-orm";
import { SettingRow } from "./setting-row";
import { SiteContentEditor } from "./site-content-editor";
import { getSiteContent } from "@/server/services/site-content";
import {
  PageHeader,
  Card,
  DataTable,
  Th,
  EmptyState,
} from "@/components/admin/ui";
import { Settings2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const db = getDb();
  const [rows, content] = await Promise.all([
    db.select().from(siteSettings).orderBy(asc(siteSettings.key)),
    getSiteContent(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage website content, contact details and configuration. Changes to website content go live immediately."
      />

      <SiteContentEditor values={content} />

      <Card>
        {rows.length === 0 ? (
          <EmptyState
            icon={Settings2}
            title="No settings configured yet"
            description="Site settings will appear here once configured."
          />
        ) : (
          <DataTable
            bare
            minWidth="44rem"
            head={
              <>
                <Th>Key</Th>
                <Th>Value</Th>
                <Th>Public</Th>
                <Th>Updated</Th>
              </>
            }
          >
            {rows.map((s) => (
              <SettingRow
                key={s.id}
                id={s.id}
                settingKey={s.key}
                value={s.value}
                isPublic={s.isPublic}
                updatedAt={s.updatedAt}
              />
            ))}
          </DataTable>
        )}
      </Card>
    </div>
  );
}
