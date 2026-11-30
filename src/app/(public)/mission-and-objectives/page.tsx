import type { Metadata } from "next";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Mission and Objectives",
  description: `The mission, vision, values and strategic objectives of ${siteConfig.legalName}.`,
};

export const dynamic = "force-dynamic";

export default function MissionPage() {
  return (
    <>
      <PageHeader
        eyebrow="Strategy"
        title="Our Mission and Objectives"
        description="NAPPD's mission, vision, values and strategic objectives — aligned with the UN Convention on the Rights of Persons with Disabilities."
      />
      <PageSection>
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-lg border-l-4 border-accent bg-card p-8">
            <h2 className="font-heading text-2xl font-bold text-primary">Our Vision</h2>
            <p className="mt-3 font-serif text-xl italic leading-relaxed text-foreground">
              A Zimbabwe where persons with psychosocial disabilities enjoy full
              rights, dignity and participation in all aspects of community life.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">Proposed vision statement — pending organisational approval.</p>
          </div>
          <div className="rounded-lg border-l-4 border-primary bg-card p-8">
            <h2 className="font-heading text-2xl font-bold text-primary">Our Mission</h2>
            <p className="mt-3 text-lg leading-relaxed text-foreground">
              To advance the rights, dignity, inclusion, participation and
              community-based recovery of persons with psychosocial disabilities
              in Zimbabwe through advocacy, peer support, capacity building and
              stakeholder engagement.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">Proposed mission statement — pending organisational approval.</p>
          </div>
        </div>
      </PageSection>

      <PageSection title="Core values" className="bg-muted/40">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Lived experience leadership", "Persons with psychosocial disabilities lead and shape our work."],
            ["Human rights", "We work within the UNCRPD framework and national law."],
            ["Dignity and respect", "Every interaction upholds the dignity of the person."],
            ["Inclusion", "Full participation in family, community and national life."],
            ["Community-based recovery", "Support delivered close to home by trained peers."],
            ["Transparency", "Open, accountable and ethical practice."],
          ].map(([t, d]) => (
            <li key={t} className="rounded-lg border border-border bg-card p-6">
              <h3 className="font-heading text-lg font-bold text-foreground">{t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{d}</p>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection title="Strategic objectives">
        <ol className="space-y-4">
          {[
            "Strengthen the collective voice and leadership of persons with psychosocial disabilities.",
            "Advance policy and legislative reform for disability inclusion and mental health.",
            "Expand community-based peer support and independent living initiatives.",
            "Build the capacity of member organisations and community structures.",
            "Reduce stigma and discrimination through public awareness and education.",
            "Promote research, knowledge dissemination and evidence-based advocacy.",
          ].map((obj, i) => (
            <li key={i} className="flex gap-5 rounded-lg border border-border bg-card p-6">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-sm font-bold text-primary-foreground">
                {i + 1}
              </span>
              <p className="pt-1.5 text-foreground">{obj}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-xs text-muted-foreground">
          Objectives shown are proposed strategic directions pending formal approval by NAPPD governance.
        </p>
      </PageSection>

      <PageSection title="Our approach" className="bg-muted/40">
        <div className="prose-nappd text-muted-foreground">
          <p>
            NAPPD applies a human rights approach grounded in the UNCRPD —
            recognising that psychosocial disability is an evolving concept and
            that barriers, not impairments, disable people.
          </p>
          <p>
            We prioritise community-based participation, meaningful involvement of
            persons with lived experience in decision-making, and partnerships
            with families, communities, government and development actors.
          </p>
        </div>
      </PageSection>
    </>
  );
}
