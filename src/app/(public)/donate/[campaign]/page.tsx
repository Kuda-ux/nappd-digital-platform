import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { getDb, schema } from "@/db";
import { donationCampaigns, donationIntents, donations, paymentTransactions } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Donate" };
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ campaign: string }> };

export default async function CampaignDonatePage({ params }: Props) {
  const { campaign: slug } = await params;
  const db = getDb();
  const rows = await db.select().from(donationCampaigns).where(and(eq(donationCampaigns.slug, slug), eq(donationCampaigns.isActive, true), eq(donationCampaigns.approvedCopy, true))).limit(1);
  const campaign = rows[0];
  if (!campaign) notFound();

  const [{ total }] = await db
    .select({ total: sql<string>`coalesce(sum(${donations.amount}), 0)` })
    .from(donations)
    .where(and(eq(donations.campaignId, campaign.id), eq(donations.status, "confirmed"), eq(donations.currency, campaign.currency)));

  const enabled = process.env.PAYMENT_PROVIDER && process.env.PAYMENT_PROVIDER !== "none";

  return (
    <>
      <PageHeader eyebrow="Donate" title={campaign.name} description={campaign.description ?? undefined} />
      <PageSection>
        <div className="mx-auto max-w-xl">
          {campaign.goalAmount && (
            <div className="mb-6">
              <div className="flex justify-between text-sm font-semibold">
                <span>{formatCurrency(total, campaign.currency)} raised</span>
                <span>Goal: {formatCurrency(campaign.goalAmount, campaign.currency)}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full bg-secondary" style={{ width: `${Math.min(100, (Number(total) / Number(campaign.goalAmount)) * 100)}%` }} />
              </div>
            </div>
          )}
          {!enabled ? (
            <div className="rounded-lg border border-border bg-card p-8 text-center">
              <p className="text-muted-foreground">Online donations are not yet enabled. Please check back soon or contact us.</p>
            </div>
          ) : (
            <form action="/api/donations/initiate" method="post" className="space-y-5 rounded-lg border border-border bg-card p-7">
              <input type="hidden" name="campaignId" value={campaign.id} />
              <div>
                <label htmlFor="amount" className="mb-1.5 block text-sm font-semibold">Amount ({campaign.currency})</label>
                <input id="amount" name="amount" type="number" min="1" step="0.01" required className="w-full rounded-md border border-border bg-white px-3.5 py-2.5" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="dname" className="mb-1.5 block text-sm font-semibold">Name</label>
                  <input id="dname" name="donorName" required className="w-full rounded-md border border-border bg-white px-3.5 py-2.5" />
                </div>
                <div>
                  <label htmlFor="demail" className="mb-1.5 block text-sm font-semibold">Email</label>
                  <input id="demail" name="donorEmail" type="email" required className="w-full rounded-md border border-border bg-white px-3.5 py-2.5" />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isAnonymous" value="true" className="h-4 w-4 accent-primary" />
                Keep my donation anonymous in public recognition
              </label>
              <button type="submit" className="w-full rounded-md bg-accent px-6 py-3 text-sm font-bold text-accent-foreground hover:bg-accent/90">
                Continue to payment
              </button>
              <p className="text-xs text-muted-foreground">Secure payment. You will only be charged after verification by the payment provider.</p>
            </form>
          )}
        </div>
      </PageSection>
    </>
  );
}
