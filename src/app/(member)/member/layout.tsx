import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/permissions";
import { Wordmark } from "@/components/public/site-header";

const nav = [
  { href: "/member/dashboard", label: "Dashboard" },
  { href: "/member/profile", label: "Profile" },
  { href: "/member/membership", label: "Membership" },
  { href: "/member/events", label: "Events" },
  { href: "/member/resources", label: "Resources" },
  { href: "/member/settings", label: "Settings" },
];

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/member");
  return (
    <div className="min-h-screen bg-muted/30">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Wordmark />
          <nav aria-label="Member" className="hidden md:block">
            <ul className="flex gap-1">
              {nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="rounded-md px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground">{n.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:block">{user.email}</span>
            <form action="/api/auth/sign-out" method="post">
              <button className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold hover:bg-muted">Sign out</button>
            </form>
          </div>
        </div>
        <nav aria-label="Member mobile" className="border-t border-border px-4 py-2 md:hidden">
          <ul className="flex gap-1 overflow-x-auto">
            {nav.map((n) => (
              <li key={n.href}><Link href={n.href} className="whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold text-muted-foreground">{n.label}</Link></li>
            ))}
          </ul>
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
