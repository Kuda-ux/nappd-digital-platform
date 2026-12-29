import type { Metadata } from "next";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { siteConfig } from "@/config/site";
import { getPublishedLeadership, getApprovedPartners } from "@/server/repositories/public-content";
import { getSiteContent } from "@/server/services/site-content";

export const metadata: Metadata = {
  title: "About NAPPD",
  description: `Learn about the ${siteConfig.legalName} — our history, governance, values and the communities we serve.`,
};

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [leadership, partners, content] = await Promise.all([
    getPublishedLeadership(),
    getApprovedPartners(),
    getSiteContent().catch(() => ({}) as Record<string, string>),
  ]);
  const intro =
    content["site.aboutIntro"]?.trim() ||
    `Learn about the ${siteConfig.legalName} — our history, governance, values and the communities we serve.`;

  return (
    <>
      <PageHeader
        eyebrow="About us"
        title="About NAPPD"
        description={intro}
      />

      <PageSection>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="prose-nappd lg:col-span-7">
            <h2>Our story</h2>
            <p>
              NAPPD was officially launched in October {siteConfig.founded}. The
              organisation emerged through collaboration among organisations led
              by persons with lived experience of mental health conditions and
              psychosocial disabilities — a founding principle that continues to
              shape everything we do.
            </p>
            <p>
              As an umbrella organisation registered as a trust, NAPPD works
              across Zimbabwe to strengthen the voice, participation and
              leadership of persons with psychosocial disabilities in policy,
              programming and community life.
            </p>
            <h2>Our values</h2>
            <ul>
              <li><strong>Nothing Without Us</strong> — lived experience leads.</li>
              <li><strong>Dignity</strong> — every person deserves respect and self-determination.</li>
              <li><strong>Inclusion</strong> — full participation in all spheres of society.</li>
              <li><strong>Community-based recovery</strong> — support close to home, among peers.</li>
              <li><strong>Accountability</strong> — transparent, rights-based practice.</li>
            </ul>
          </div>
          <aside className="lg:col-span-5">
            <div className="rounded-lg border border-border bg-card p-7">
              <h3 className="font-heading text-lg font-bold text-primary">At a glance</h3>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between border-b border-border pb-2">
                  <dt className="text-muted-foreground">Founded</dt>
                  <dd className="font-semibold">October {siteConfig.founded}</dd>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="font-semibold">Umbrella organisation (trust)</dd>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <dt className="text-muted-foreground">Country</dt>
                  <dd className="font-semibold">Zimbabwe</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Framework</dt>
                  <dd className="font-semibold">UNCRPD-aligned</dd>
                </div>
              </dl>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Organisational details are being verified and will be updated once
              confirmed by NAPPD governance.
            </p>
          </aside>
        </div>
      </PageSection>

      {leadership.length > 0 && (
        <PageSection title="Leadership" className="bg-muted/40">
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {leadership.map((l) => (
              <li key={l.id} className="rounded-lg border border-border bg-card p-6">
                <h3 className="font-heading text-lg font-bold text-foreground">{l.name}</h3>
                <p className="text-sm font-semibold text-secondary">{l.role}</p>
                {l.bio && <p className="mt-2 text-sm text-muted-foreground">{l.bio}</p>}
              </li>
            ))}
          </ul>
        </PageSection>
      )}

      {partners.length > 0 && (
        <PageSection title="Partners & allies">
          <ul className="flex flex-wrap gap-x-10 gap-y-4">
            {partners.map((p) => (
              <li key={p.id} className="font-heading text-lg font-bold text-muted-foreground">
                {p.name}
              </li>
            ))}
          </ul>
        </PageSection>
      )}
    </>
  );
}
