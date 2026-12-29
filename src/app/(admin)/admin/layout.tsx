import { redirect } from "next/navigation";
import { getSessionUser, hasPermission, type PermissionKey } from "@/server/permissions";
import { AdminShell, type AdminNavSection } from "@/components/admin/admin-shell";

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
  { section: "Website", items: [
    { href: "/admin/site-content", label: "Site Content", perm: "content.edit" },
    { href: "/admin/media", label: "Media Library", perm: "media.manage" },
    { href: "/admin/navigation", label: "Navigation", perm: "settings.manage" },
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
  const sections: AdminNavSection[] = visible
    .filter((s) => s.items.some((i) => i.allowed))
    .map((s) => ({ section: s.section, items: s.items.filter((i) => i.allowed) }));

  return (
    <AdminShell user={{ name: user.name, email: user.email }} sections={sections}>
      {children}
    </AdminShell>
  );
}
