import { getDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { asc } from "drizzle-orm";
import { SettingRow } from "./setting-row";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const db = getDb();
  const rows = await db.select().from(siteSettings).orderBy(asc(siteSettings.key));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-muted-foreground">
          Organisation-wide configuration stored in <code className="rounded bg-muted px-1">site_settings</code>.
          Values are stored as JSON — enter plain text for string values.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center text-muted-foreground">
          No settings configured yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Key</th>
                <th className="px-4 py-3 text-left font-semibold">Value</th>
                <th className="px-4 py-3 text-left font-semibold">Public</th>
                <th className="px-4 py-3 text-left font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody>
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
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
