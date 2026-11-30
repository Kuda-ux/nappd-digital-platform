import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser, hasPermission, type PermissionKey } from "@/server/permissions";
import { Wordmark } from "@/components/public/site-header";

const NAV: { section: string; items: { href: string; label: string; perm?: PermissionKey }[] }[] = [
  { section: "Overview", items: [{ href: "/admin/dashboard", label: "Dashboard" }] },
  { section: "Membership", items: [
    { href: "/admin/membership/applications", label: "Applications", perm: "membership.review" },
    { href: "/admin/membership", label: "Members", perm: "membership.read" },
    { href: "/admin/organisations", label: "Organisations", perm: "organisations.manage" },
  ]},
  { section: "Work", items: [
    { href: "/admin/programmes", label: "Programmes", perm: "programmes.read" },
    { href: "/admin/events", label: "Events", perm: "events.manage" },
    { href: "/admin/resources", label: "Resources", perm: "resources.read" as PermissionKey },
    { href: "/admin/news", label: "News & Content", perm: "content.edit" },
  ]},
  { section: "Operations", items: [
    { href: "/admin/enquiries", label: "Enquiries", perm: "enquiries.manage" },
    { href: "/admin/donations", label: "Donations", perm: "donations.read" },
    { href: "/admin/reports", label: "Reports", perm: "reports.read" },
  ]},
  { section: "Administration", items: [
    { href: "/admin/users", label: "Users & Roles", perm: "users.manage" },
    { href: "/admin/settings", label: "Settings", perm: "settings.manage" },
    { href: "/admin/audit", label: "Audit Log", perm: "audit.read" },
  ]},
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  // Compute visible nav based on permissions
  const visible = await Promise.all(
    NAV.map(async (s) => ({
      ...s,
      items: await Promise.all(s.items.map(async (i) => ({ ...i, allowed: !i.perm || (await hasPermission(user.id, i.perm)) }))),
    }))
  );
  const sections = visible.filter((s) => s.items.some((i) => i.allowed));

  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        <div className="border-b border-border p-5"><Wordmark /></div>
        <nav aria-label="Admin" className="p-3">
          {sections.map((s) => (
            <div key={s.section} className="mb-4">
              <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{s.section}</p>
              <ul className="space-y-0.5">
                {s.items.filter((i) => i.allowed).map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} className="block rounded-md px-3 py-2 text-sm font-semibold text-foreground/80 hover:bg-muted hover:text-foreground">
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <p className="text-sm font-semibold text-muted-foreground">NAPPD Admin Portal</p>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:block">{user.email}</span>
            <form action="/api/auth/sign-out" method="post">
              <button className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold hover:bg-muted">Sign out</button>
            </form>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
