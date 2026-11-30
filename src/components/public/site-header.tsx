"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

const primaryNav = [
  { label: "Home", href: "/" },
  { label: "About NAPPD", href: "/about" },
  { label: "Our Mission and Objectives", href: "/mission-and-objectives" },
  { label: "Programmes and Projects", href: "/programmes" },
  { label: "News and Activities", href: "/news" },
  { label: "Resources", href: "/resources" },
  { label: "Contact Us", href: "/contact" },
];

const secondaryNav = [
  { label: "Events", href: "/events" },
  { label: "Donate", href: "/donate" },
  { label: "Member Login", href: "/login" },
];

export function Wordmark({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${siteConfig.name} — home`}>
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-sm font-heading text-sm font-bold",
          light ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground"
        )}
        aria-hidden="true"
      >
        N
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn("font-heading text-lg font-bold tracking-tight", light ? "text-white" : "text-primary")}>
          NAPPD
        </span>
        <span className={cn("text-[10px] font-medium uppercase tracking-[0.18em]", light ? "text-white/70" : "text-muted-foreground")}>
          Zimbabwe
        </span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/95 backdrop-blur-sm">
      {/* Slim secondary bar — verified contact info only */}
      <div className="hidden border-b border-border/60 bg-primary text-primary-foreground md:block">
        <div className="mx-auto flex h-9 max-w-[90rem] items-center justify-between px-6 text-xs">
          <p className="font-medium tracking-wide">
            National Association of Persons with Psychosocial Disabilities — Zimbabwe
          </p>
          <p className="italic text-primary-foreground/80">{siteConfig.slogan}</p>
        </div>
      </div>

      <div className="mx-auto flex h-18 max-w-[90rem] items-center justify-between gap-4 px-4 sm:px-6">
        <Wordmark />

        {/* Desktop primary nav */}
        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {primaryNav.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "rounded-md px-3 py-2 text-[13.5px] font-semibold transition-colors",
                      active ? "text-primary" : "text-foreground/75 hover:text-primary hover:bg-muted"
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="hidden items-center gap-2 xl:flex">
          {secondaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-md px-3 py-2 text-[13.5px] font-semibold transition-colors",
                pathname.startsWith(item.href) ? "text-primary" : "text-muted-foreground hover:text-primary"
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/membership/apply"
            className="ml-1 inline-flex h-10 items-center gap-1.5 rounded-md bg-accent px-4 text-sm font-bold text-accent-foreground transition-colors hover:bg-accent/90"
          >
            Become a Member <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-foreground hover:bg-muted xl:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" aria-hidden="true" /> : <Menu className="h-6 w-6" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile nav */}
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-border bg-background xl:hidden">
          <ul className="max-h-[70vh] overflow-y-auto px-4 py-3">
            {[...primaryNav, ...secondaryNav].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "block rounded-md px-3 py-3 text-base font-semibold",
                    pathname.startsWith(item.href) ? "bg-muted text-primary" : "text-foreground hover:bg-muted"
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <Link
                href="/membership/apply"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-3.5 text-base font-bold text-accent-foreground"
              >
                Become a Member <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
