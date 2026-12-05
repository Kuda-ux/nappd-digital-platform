"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  Building2,
  FolderKanban,
  CalendarDays,
  Newspaper,
  BookOpen,
  HeartHandshake,
  Mail,
  BarChart3,
  ScrollText,
  Settings,
  ShieldCheck,
  Globe,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/auth/sign-out-button";
import type { PermissionKey } from "@/server/permissions";

const ICONS: Record<string, LucideIcon> = {
  "/admin/dashboard": LayoutDashboard,
  "/admin/membership/applications": ClipboardCheck,
  "/admin/membership": Users,
  "/admin/organisations": Building2,
  "/admin/programmes": FolderKanban,
  "/admin/events": CalendarDays,
  "/admin/resources": BookOpen,
  "/admin/news": Newspaper,
  "/admin/enquiries": Mail,
  "/admin/donations": HeartHandshake,
  "/admin/reports": BarChart3,
  "/admin/users": ShieldCheck,
  "/admin/settings": Settings,
  "/admin/audit": ScrollText,
};

export type AdminNavItem = { href: string; label: string; perm?: PermissionKey };
export type AdminNavSection = { section: string; items: AdminNavItem[] };

function isActive(pathname: string, href: string) {
  if (href === "/admin/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

function Brand() {
  return (
    <Link href="/admin/dashboard" className="flex items-center gap-3 px-2" aria-label="NAPPD Admin — dashboard">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
        <Image src="/images/nappd-logo.webp" alt="" width={28} height={28} className="h-7 w-auto object-contain" />
      </span>
      <span className="min-w-0">
        <span className="block font-heading text-[15px] font-bold leading-tight text-white">NAPPD</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
          Admin Console
        </span>
      </span>
    </Link>
  );
}

function NavList({
  sections,
  pathname,
  onNavigate,
}: {
  sections: AdminNavSection[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
      {sections.map((s) => (
        <div key={s.section}>
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
            {s.section}
          </p>
          <ul className="space-y-0.5">
            {s.items.map((i) => {
              const active = isActive(pathname, i.href);
              const Icon = ICONS[i.href] ?? LayoutDashboard;
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-semibold transition-colors duration-150",
                      active
                        ? "bg-white/10 text-white shadow-[inset_3px_0_0_0_var(--color-accent)]"
                        : "text-white/60 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-[18px] w-[18px] shrink-0 transition-colors",
                        active ? "text-accent" : "text-white/40 group-hover:text-white/70"
                      )}
                      strokeWidth={2}
                    />
                    {i.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ user }: { user: { name?: string | null; email: string } }) {
  const initials = (user.name ?? user.email)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/20 text-sm font-bold text-accent">
          {initials || "A"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-white">{user.name ?? user.email}</p>
          <p className="truncate text-[11px] text-white/45">{user.email}</p>
        </div>
        <SignOutButton redirectTo="/" className="text-white/50 hover:bg-white/10 hover:text-white" />
      </div>
      <Link
        href="/"
        className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-semibold text-white/55 transition-colors hover:bg-white/5 hover:text-white"
      >
        <Globe className="h-4 w-4" /> View website
      </Link>
    </div>
  );
}

export function AdminShell({
  user,
  sections,
  children,
}: {
  user: { name?: string | null; email: string };
  sections: AdminNavSection[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const currentSection = sections.find((s) => s.items.some((i) => isActive(pathname, i.href)));
  const currentItem = currentSection?.items.find((i) => isActive(pathname, i.href));

  return (
    <div className="flex min-h-screen bg-[#f2f5f9]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-navy lg:flex">
        <div className="px-5 pb-5 pt-6">
          <Brand />
        </div>
        <NavList sections={sections} pathname={pathname} />
        <SidebarFooter user={user} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-navy/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-navy shadow-2xl">
            <div className="flex items-center justify-between px-5 pb-5 pt-6">
              <Brand />
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavList sections={sections} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            <SidebarFooter user={user} />
          </aside>
        </div>
      )}

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border/70 bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm sm:flex">
              <span className="font-semibold text-foreground">{currentSection?.section ?? "Admin"}</span>
              {currentItem && currentItem.href !== "/admin/dashboard" && (
                <>
                  <span className="text-border">/</span>
                  <span className="truncate font-medium text-muted-foreground">{currentItem.label}</span>
                </>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden items-center gap-1.5 rounded-lg border border-border/70 px-3 py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground sm:inline-flex"
            >
              <Globe className="h-4 w-4" /> Website
            </Link>
            <SignOutButton redirectTo="/" variant="outline" size="sm" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[88rem] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
