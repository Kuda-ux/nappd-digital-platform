import Link from "next/link";
import { siteConfig } from "@/config/site";
import { Wordmark } from "./site-header";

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

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-border bg-primary text-primary-foreground">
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
          </div>
          {Object.entries(footerNav).map(([heading, links]) => (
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
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-primary-foreground/15 pt-6 text-xs text-primary-foreground/60 sm:flex-row sm:items-center">
          <p>
            © {year} {siteConfig.legalName}. All rights reserved.
          </p>
          <p>
            Platform developed by KuWeX Studios ·{" "}
            <Link href="/accessibility" className="underline hover:text-white">
              Accessibility statement
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
