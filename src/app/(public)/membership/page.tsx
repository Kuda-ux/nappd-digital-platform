import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { getDb, schema } from "@/db";
import { membershipCategories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Membership",
  description: "Learn about NAPPD membership categories and how to join.",
};

export const dynamic = "force-dynamic";

export default async function MembershipPage() {
  const db = getDb();
  const cats = await db
    .select()
    .from(membershipCategories)
    .where(eq(membershipCategories.isActive, true))
    .orderBy(membershipCategories.sortOrder);

  return (
    <>
      <PageHeader
        eyebrow="Membership"
        title="Become a Member"
        description="Join NAPPD — a community of organisations and individuals working together for the rights and inclusion of persons with psychosocial disabilities in Zimbabwe."
      />
      <PageSection>
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h2 className="font-heading text-2xl font-bold">Membership categories</h2>
            <ul className="mt-6 space-y-4">
              {cats.map((c) => (
                <li key={c.id} className="flex gap-4 rounded-lg border border-border bg-card p-6">
                  <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
                  <div>
                    <h3 className="font-heading text-lg font-bold">{c.name}</h3>
                    {c.description && <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>}
                  </div>
                </li>
              ))}
              {cats.length === 0 && (
                <li className="rounded-lg border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
                  Membership categories are being finalized by NAPPD. Please check back soon or contact us.
                </li>
              )}
            </ul>
            <p className="mt-6 text-xs text-muted-foreground">
              Membership categories require NAPPD approval before activation.
              You will not be asked for diagnosis, medical history or identification documents as part of a standard application.
            </p>
          </div>
          <aside className="space-y-4">
            <div className="rounded-lg bg-primary p-7 text-primary-foreground">
              <h3 className="font-heading text-lg font-bold">Ready to apply?</h3>
              <p className="mt-2 text-sm text-primary-foreground/80">
                Complete the membership application — it takes about 10 minutes.
              </p>
              <Link href="/membership/apply" className="mt-5 inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-bold text-accent-foreground hover:bg-accent/90">
                Start application <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="rounded-lg border border-border bg-card p-7">
              <h3 className="font-heading text-lg font-bold">Already applied?</h3>
              <p className="mt-2 text-sm text-muted-foreground">Check your application status with your reference number.</p>
              <Link href="/membership/status" className="mt-4 inline-block text-sm font-bold text-primary hover:underline">Check status</Link>
            </div>
          </aside>
        </div>
      </PageSection>
    </>
  );
}
