import Link from "next/link";
import { getDb } from "@/db";
import { donations, donationIntents, donationCampaigns, donors } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatCurrency, formatDateTime, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  created: "bg-muted text-muted-foreground",
  pending: "bg-warning/10 text-warning",
  processing: "bg-info/10 text-info",
  confirmed: "bg-success/10 text-success",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  refunded: "bg-accent/20 text-accent-foreground",
  reversed: "bg-accent/20 text-accent-foreground",
};

export default async function DonationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const rows = await db
    .select({
      donation: donations,
      intent: donationIntents,
      campaign: donationCampaigns,
      donor: donors,
    })
    .from(donations)
    .leftJoin(donationIntents, eq(donations.intentId, donationIntents.id))
    .leftJoin(donationCampaigns, eq(donations.campaignId, donationCampaigns.id))
    .leftJoin(donors, eq(donations.donorId, donors.id))
    .where(status ? eq(donations.status, status as never) : undefined)
    .orderBy(desc(donations.createdAt))
    .limit(200);

  const counts = await db
    .select({ status: donations.status, c: sql<number>`count(*)` })
    .from(donations)
    .groupBy(donations.status);

  const totals = await db
    .select({ currency: donations.currency, total: sql<string>`coalesce(sum(${donations.amount}),0)` })
    .from(donations)
    .where(eq(donations.status, "confirmed"))
    .groupBy(donations.currency);

  const filters = ["created", "pending", "processing", "confirmed", "failed", "refunded"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Donations</h1>
        <p className="mt-1 text-muted-foreground">
          Donation records are only marked confirmed after payment-provider verification — never from a browser redirect.
        </p>
      </div>

      {totals.length > 0 && (
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {totals.map((t) => (
            <div key={t.currency} className="rounded-lg border border-success/30 bg-success/5 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Confirmed · {t.currency}</dt>
              <dd className="mt-1 font-heading text-2xl font-bold text-success">{formatCurrency(t.total, t.currency)}</dd>
            </div>
          ))}
        </dl>
      )}

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        <Link
          href="/admin/donations"
          className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold", !status ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
        >
          All ({counts.reduce((a, b) => a + Number(b.c), 0)})
        </Link>
        {filters.map((s) => {
          const c = counts.find((x) => x.status === s);
          return (
            <Link
              key={s}
              href={`/admin/donations?status=${s}`}
              className={cn("rounded-full border px-4 py-1.5 text-sm font-semibold capitalize", status === s ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}
            >
              {s} ({c ? Number(c.c) : 0})
            </Link>
          );
        })}
      </nav>

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-4 py-3 text-left font-semibold">Amount</th>
              <th className="px-4 py-3 text-left font-semibold">Donor</th>
              <th className="px-4 py-3 text-left font-semibold">Campaign</th>
              <th className="px-4 py-3 text-left font-semibold">Receipt</th>
              <th className="px-4 py-3 text-left font-semibold">Date</th>
              <th className="px-4 py-3 text-left font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No donations in this view.</td></tr>
            )}
            {rows.map(({ donation, intent, campaign, donor }) => (
              <tr key={donation.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                <td className="px-4 py-3 font-bold">{formatCurrency(donation.amount, donation.currency)}</td>
                <td className="px-4 py-3">
                  {intent?.isAnonymous || donor?.isAnonymous ? (
                    <span className="text-muted-foreground italic">Anonymous</span>
                  ) : (
                    <span className="font-semibold">{donor?.name ?? intent?.donorName ?? "—"}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">{campaign?.name ?? "General"}</td>
                <td className="px-4 py-3 font-mono text-xs">{donation.receiptNumber ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{formatDateTime(donation.confirmedAt ?? donation.createdAt)}</td>
                <td className="px-4 py-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", STATUS_STYLES[donation.status] ?? "bg-muted")}>
                    {donation.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
