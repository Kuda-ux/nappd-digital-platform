import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { OrganisationJsonLd } from "@/components/json-ld";
import { getNavigation } from "@/server/repositories/public-content";
import { getSiteContent } from "@/server/services/site-content";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [primaryNav, content] = await Promise.all([
    getNavigation("primary").catch(() => []),
    getSiteContent().catch(() => ({}) as Record<string, string>),
  ]);
  return (
    <>
      <SiteHeader
        managedNav={primaryNav.map((n) => ({ label: n.label, href: n.href }))}
        announcement={content["site.announcement"]?.trim() || undefined}
      />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <OrganisationJsonLd />
    </>
  );
}
