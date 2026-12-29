import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Wordmark } from "./site-header";
import { getNavigation } from "@/server/repositories/public-content";
import { getSiteContent } from "@/server/services/site-content";

const footerNav = {
  Organisation: [
    { label: "About NAPPD", href: "/about" },
    { label: "Mission and Objectives", href: "/mission-and-objectives" },
    { label: "Programmes and Projects", href: "/programmes" },
    { label: "News and Activities", href: "/news" },
  ],
  Participate: [
    { label: "Become a Member", href: "/membership/apply" },
    { label: "Events", href: "/events" },
    { label: "Resources", href: "/resources" },
    { label: "Donate", href: "/donate" },
    { label: "Member Login", href: "/login" },
  ],
  Support: [
    { label: "Contact Us", href: "/contact" },
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Accessibility", href: "/accessibility" },
    { label: "Terms of Use", href: "/terms" },
  ],
};

const SOCIAL_LABELS: Record<string, string> = {
  "social.facebook": "Facebook",
  "social.instagram": "Instagram",
  "social.linkedin": "LinkedIn",
  "social.twitter": "X / Twitter",
  "social.youtube": "YouTube",
};

export async function SiteFooter() {
  const year = new Date().getFullYear();
  const [managedFooter, content] = await Promise.all([
    getNavigation("footer").catch(() => []),
    getSiteContent().catch(() => ({}) as Record<string, string>),
  ]);
  const managedLinks = managedFooter.map((n) => ({ label: n.label, href: n.href }));
  const contactLines = [
    content["contact.address"]?.trim(),
    content["contact.phone"]?.trim() && `Tel: ${content["contact.phone"].trim()}`,
    content["contact.email"]?.trim(),
  ].filter(Boolean) as string[];
  const socialLinks = Object.entries(SOCIAL_LABELS)
    .map(([key, label]) => ({ label, href: content[key]?.trim() }))
    .filter((s): s is { label: string; href: string } => Boolean(s.href));
  return (
    <footer className="mt-auto border-t border-white/10 bg-navy text-navy-foreground">
      <div className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Wordmark light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/75">
              {siteConfig.legalName}. Advocating for the rights, dignity, inclusion,
              participation and community-based recovery of persons with psychosocial
              disabilities in Zimbabwe.
            </p>
            <p className="mt-4 font-serif text-lg italic text-accent">
              “{siteConfig.slogan}”
            </p>
            {contactLines.length > 0 && (
              <address className="mt-4 space-y-1 text-sm not-italic leading-relaxed text-primary-foreground/75">
                {contactLines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </address>
            )}
            {socialLinks.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5">
                {socialLinks.map((s) => (
                  <li key={s.href}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-accent underline-offset-4 transition-colors hover:text-white hover:underline"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {managedLinks.length > 0 ? (
            <nav aria-label="Footer">
              <h2 className="font-heading text-sm font-bold uppercase tracking-[0.14em] text-accent">
                Explore
              </h2>
              <ul className="mt-4 space-y-2.5">
                {managedLinks.map((l) => (
                  <li key={l.href + l.label}>
                    <Link
                      href={l.href}
                      className="text-sm text-primary-foreground/80 transition-colors hover:text-white"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            Object.entries(footerNav).map(([heading, links]) => (
              <nav key={heading} aria-label={heading}>
                <h2 className="font-heading text-sm font-bold uppercase tracking-[0.14em] text-accent">
                  {heading}
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="text-sm text-primary-foreground/80 transition-colors hover:text-white"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))
          )}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-navy-foreground/60 sm:flex-row sm:items-center">
          <p>
            © {year} {siteConfig.legalName}. All rights reserved.
          </p>
          <p>
            <Link href="/accessibility" className="underline hover:text-white">
              Accessibility statement
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
