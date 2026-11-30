import type { Metadata } from "next";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { siteConfig } from "@/config/site";
import { getDb, schema } from "@/db";
import { donationCampaigns, siteSettings } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { HandHeart } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Donate",
  description: "Support NAPPD's work advancing the rights of persons with psychosocial disabilities in Zimbabwe.",
};

export const dynamic = "force-dynamic";

export default async function DonatePage() {
  const db = getDb();
  const [campaigns, enabledRows] = await Promise.all([
    db.select().from(donationCampaigns).where(and(eq(donationCampaigns.isActive, true), eq(donationCampaigns.approvedCopy, true))),
    db.select().from(siteSettings).where(eq(siteSettings.key, "donations.enabled")).limit(1),
  ]);
  const donationsEnabled = enabledRows[0]?.value === true && process.env.PAYMENT_PROVIDER && process.env.PAYMENT_PROVIDER !== "none";

  return (
    <>
      <PageHeader eyebrow="Support our work" title="Donate" description="Your support helps NAPPD advance disability rights, peer support and community inclusion across Zimbabwe." />
      <PageSection>
        {!donationsEnabled ? (
          <div className="mx-auto max-w-2xl rounded-lg border border-border bg-card p-10 text-center">
            <HandHeart className="mx-auto h-10 w-10 text-accent" aria-hidden="true" />
            <h2 className="mt-4 font-heading text-2xl font-bold">Online donations coming soon</h2>
            <p className="mt-3 text-muted-foreground">
              NAPPD is finalising secure payment arrangements. In the meantime,
              please contact us to discuss partnership or support opportunities.
            </p>
            <Link href="/contact" className="mt-6 inline-block rounded-md bg-primary px-6 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/90">
              Contact us
            </Link>
          </div>
        ) : campaigns.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
            No active campaigns at this time.
          </div>
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {campaigns.map((c) => (
              <li key={c.id} className="rounded-lg border border-border bg-card p-7">
                <h2 className="font-heading text-xl font-bold">{c.name}</h2>
                {c.description && <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>}
                <Link href={`/donate/${c.slug}`} className="mt-5 inline-block rounded-md bg-accent px-5 py-2.5 text-sm font-bold text-accent-foreground hover:bg-accent/90">
                  Donate to {c.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-10 max-w-2xl text-xs text-muted-foreground">
          NAPPD does not use manipulative fundraising tactics. All donations are
          processed securely and receipts are issued for confirmed contributions.
          Financial reporting is available to authorised partners on request.
        </p>
      </PageSection>
    </>
  );
}
