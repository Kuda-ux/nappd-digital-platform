import type { Metadata } from "next";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { siteConfig } from "@/config/site";
import { getSiteContent } from "@/server/services/site-content";
import { EnquiryForm } from "./enquiry-form";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with NAPPD Zimbabwe — enquiries, partnerships and general information.",
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const content = await getSiteContent().catch(() => ({}) as Record<string, string>);
  const pick = (key: string, fallback: string) => content[key]?.trim() || fallback;
  const c = {
    email: pick("contact.email", siteConfig.contact.email),
    phone: pick("contact.phone", siteConfig.contact.phone),
    whatsapp: pick("contact.whatsapp", siteConfig.contact.whatsapp),
    address: pick("contact.address", siteConfig.contact.address),
    officeHours: pick("contact.officeHours", siteConfig.contact.officeHours),
  };
  const hasAnyContact = c.email || c.phone || c.address;

  return (
    <>
      <PageHeader eyebrow="Get in touch" title="Contact Us" description="Questions, partnership enquiries and general information about NAPPD's work." />
      <PageSection>
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-2xl font-bold">Send us an enquiry</h2>
            <div className="mt-6">
              <EnquiryForm />
            </div>
          </div>
          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-card p-7">
              <h3 className="font-heading text-lg font-bold text-primary">Important notice</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                NAPPD is not an emergency or clinical service. If you or someone
                you know is in crisis, please contact your nearest health facility
                or emergency services.
              </p>
            </div>
            {hasAnyContact ? (
              <div className="rounded-lg border border-border bg-card p-7">
                <h3 className="font-heading text-lg font-bold text-primary">Contact details</h3>
                <dl className="mt-4 space-y-3 text-sm">
                  {c.address && <div><dt className="text-muted-foreground">Address</dt><dd className="font-semibold">{c.address}</dd></div>}
                  {c.phone && <div><dt className="text-muted-foreground">Phone</dt><dd className="font-semibold">{c.phone}</dd></div>}
                  {c.whatsapp && <div><dt className="text-muted-foreground">WhatsApp</dt><dd className="font-semibold">{c.whatsapp}</dd></div>}
                  {c.email && <div><dt className="text-muted-foreground">Email</dt><dd className="font-semibold">{c.email}</dd></div>}
                  {c.officeHours && <div><dt className="text-muted-foreground">Office hours</dt><dd className="font-semibold">{c.officeHours}</dd></div>}
                </dl>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-border bg-card p-7">
                <h3 className="font-heading text-lg font-bold text-primary">Contact details</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Verified contact details will be published here once confirmed
                  by NAPPD. Please use the enquiry form in the meantime.
                </p>
              </div>
            )}
          </div>
        </div>
      </PageSection>
    </>
  );
}
