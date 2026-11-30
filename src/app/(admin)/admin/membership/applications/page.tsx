import { getDb } from "@/db";
import { membershipApplications } from "@/db/schema";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function Page() {
  const db = getDb();
  let rows: any[] = [];
  try {
    rows = await db.select().from(membershipApplications).orderBy(desc((membershipApplications as any).createdAt)).limit(50) as any[];
  } catch {
    rows = [];
  }
  const cols = rows[0] ? Object.keys(rows[0]).slice(0, 6) : [];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Application review queue</h1>
        <p className="mt-1 text-muted-foreground">{rows.length} record(s). Module UI in progress.</p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>{cols.length ? cols.map((k)=><th key={k} className="px-4 py-3 text-left font-semibold capitalize">{k.replace(/([A-Z])/g,' ')}</th>) : <th className="px-4 py-3 text-left font-semibold">No records</th>}</tr>
          </thead>
          <tbody>
            {rows.map((r,i)=>(
              <tr key={i} className="border-b border-border last:border-0">
                {cols.map((k)=><td key={k} className="max-w-48 truncate px-4 py-3">{String(r[k]??'—')}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
