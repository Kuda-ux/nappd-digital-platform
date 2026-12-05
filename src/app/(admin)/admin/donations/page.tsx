import { HeartHandshake } from "lucide-react";
import { getDb } from "@/db";
import { donations, donationIntents, donationCampaigns, donors } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import {
  PageHeader,
  FilterTabs,
  DataTable,
  Th,
  Td,
  Tr,
  StatusBadge,
  EmptyState,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";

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

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);

  const tabs = [
    { value: "", label: "All", count: counts.reduce((a, b) => a + Number(b.c), 0) },
    { value: "created", label: "Created", count: countFor("created") },
    { value: "pending", label: "Pending", count: countFor("pending") },
    { value: "processing", label: "Processing", count: countFor("processing") },
    { value: "confirmed", label: "Confirmed", count: countFor("confirmed") },
    { value: "failed", label: "Failed", count: countFor("failed") },
    { value: "refunded", label: "Refunded", count: countFor("refunded") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Donations"
        description="Donation records are only marked confirmed after payment-provider verification — never from a browser redirect."
      />

      {totals.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {totals.map((t) => (
            <div
              key={t.currency}
              className="rounded-xl border border-success/30 bg-success/5 px-5 py-4 shadow-[0_1px_2px_rgba(16,43,70,0.05)]"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                Confirmed · {t.currency}
              </p>
              <p className="mt-1.5 font-heading text-2xl font-bold text-success">
                {formatCurrency(t.total, t.currency)}
              </p>
            </div>
          ))}
        </div>
      )}

      <FilterTabs basePath="/admin/donations" tabs={tabs} active={status} />

      <DataTable
        minWidth="52rem"
        isEmpty={rows.length === 0}
        emptyColSpan={6}
        empty={
          <EmptyState
            icon={HeartHandshake}
            title="No donations in this view"
            description="Confirmed donations will appear here once payments are processed."
          />
        }
        head={
          <>
            <Th>Amount</Th>
            <Th>Donor</Th>
            <Th>Campaign</Th>
            <Th>Receipt</Th>
            <Th>Date</Th>
            <Th>Status</Th>
          </>
        }
      >
        {rows.map(({ donation, intent, campaign, donor }) => (
          <Tr key={donation.id}>
            <Td className="font-bold text-foreground">{formatCurrency(donation.amount, donation.currency)}</Td>
            <Td>
              {intent?.isAnonymous || donor?.isAnonymous ? (
                <span className="italic text-muted-foreground">Anonymous</span>
              ) : (
                <span className="font-semibold">{donor?.name ?? intent?.donorName ?? "—"}</span>
              )}
            </Td>
            <Td className="text-muted-foreground">{campaign?.name ?? "General"}</Td>
            <Td className="font-mono text-xs text-muted-foreground">{donation.receiptNumber ?? "—"}</Td>
            <Td className="text-muted-foreground">
              {formatDateTime(donation.confirmedAt ?? donation.createdAt)}
            </Td>
            <Td>
              <StatusBadge status={donation.status} />
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
