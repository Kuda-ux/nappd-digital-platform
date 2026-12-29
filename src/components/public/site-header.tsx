"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight, HeartHandshake, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

const primaryNav = [
  { label: "Home", href: "/" },
  { label: "About NAPPD", href: "/about" },
  { label: "Our Work", href: "/programmes" },
  { label: "Events", href: "/events" },
  { label: "News & Stories", href: "/news" },
  { label: "Resources", href: "/resources" },
  { label: "Contact Us", href: "/contact" },
];

const membershipNav = [
  { label: "Membership", href: "/membership" },
  { label: "Apply to Join", href: "/membership/apply" },
  { label: "Check Application Status", href: "/membership/status" },
  { label: "Member Login", href: "/login" },
];

export function Wordmark({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label={`${siteConfig.name} — home`}>
      {/* Official NAPPD logo — asset must not be recoloured or distorted */}
      <Image
        src="/images/nappd-logo.webp"
        alt=""
        width={220}
        height={110}
        priority
        className={cn("h-11 w-auto object-contain", light && "rounded-sm")}
      />
      <span className="sr-only">
        {siteConfig.name} — {siteConfig.tagline}
      </span>
    </Link>
  );
}

function NavLink({
  href,
  label,
  pathname,
  onClick,
  className,
}: {
  href: string;
  label: string;
  pathname: string;
  onClick?: () => void;
  className?: string;
}) {
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "rounded-md px-3 py-2 text-[13.5px] font-semibold transition-colors",
        active ? "text-primary" : "text-foreground/75 hover:text-primary hover:bg-muted",
        className
      )}
    >
      {label}
    </Link>
  );
}

export function SiteHeader({
  managedNav,
  announcement,
}: {
  managedNav?: { label: string; href: string }[];
  announcement?: string;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  const navItems = managedNav && managedNav.length > 0 ? managedNav : primaryNav;
  const mobileMembership = managedNav && managedNav.length > 0
    ? membershipNav.filter((m) => !navItems.some((n) => n.href === m.href))
    : membershipNav;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b bg-background/95 backdrop-blur-sm transition-shadow",
        scrolled ? "border-border shadow-md" : "border-border/70 shadow-none"
      )}
    >
      {announcement && (
        <div className="bg-accent px-4 py-1.5 text-center text-xs font-semibold text-accent-foreground">
          {announcement}
        </div>
      )}
      {/* Slim utility bar — identity + slogan */}
      <div className="hidden border-b border-white/10 bg-navy text-navy-foreground md:block">
        <div className="mx-auto flex h-9 max-w-[90rem] items-center justify-between px-6 text-xs">
          <p className="font-medium tracking-wide">
            National Association of Persons with Psychosocial Disabilities — Zimbabwe
          </p>
          <p className="italic text-white/70">{siteConfig.slogan}</p>
        </div>
      </div>

      <div className="mx-auto flex h-18 max-w-[90rem] items-center justify-between gap-4 px-4 sm:px-6">
        <Wordmark />

        {/* Desktop primary nav */}
        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {navItems.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href} label={item.label} pathname={pathname} />
              </li>
            ))}
          </ul>
        </nav>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2 xl:flex">
          <Link
            href="/login"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[13.5px] font-semibold transition-colors",
              pathname.startsWith("/login")
                ? "text-primary"
                : "text-muted-foreground hover:text-primary hover:bg-muted"
            )}
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Member Login
          </Link>
          <Link
            href="/donate"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-[13.5px] font-semibold text-muted-foreground transition-colors hover:text-primary hover:bg-muted"
          >
            <HeartHandshake className="h-4 w-4" aria-hidden="true" />
            Donate
          </Link>
          <Link
            href="/membership/apply"
            className="ml-1 inline-flex h-10 items-center gap-1.5 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow"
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
          <div className="max-h-[70vh] overflow-y-auto px-4 py-3">
            <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Explore NAPPD
            </p>
            <ul>
              {navItems.map((item) => (
                <li key={item.href}>
                  <NavLink
                    href={item.href}
                    label={item.label}
                    pathname={pathname}
                    onClick={() => setOpen(false)}
                    className="block py-3 text-base"
                  />
                </li>
              ))}
            </ul>

            <p className="px-3 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Membership
            </p>
            <ul>
              {mobileMembership.map((item) => (
                <li key={item.href}>
                  <NavLink
                    href={item.href}
                    label={item.label}
                    pathname={pathname}
                    onClick={() => setOpen(false)}
                    className="block py-3 text-base"
                  />
                </li>
              ))}
              <li>
                <Link
                  href="/donate"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-md px-3 py-3 text-base font-semibold text-foreground hover:bg-muted"
                >
                  <HeartHandshake className="h-4 w-4 text-primary" aria-hidden="true" />
                  Donate
                </Link>
              </li>
            </ul>

            <div className="mt-3 space-y-2 border-t border-border pt-4">
              <Link
                href="/membership/apply"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3.5 text-base font-bold text-primary-foreground"
              >
                Become a Member <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="flex items-center justify-center gap-2 rounded-md border border-border px-4 py-3 text-base font-semibold text-foreground hover:bg-muted"
              >
                <UserRound className="h-4 w-4" aria-hidden="true" />
                Member Login
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
