import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import { SignOutButton } from "@/components/auth/sign-out-button";

export const dynamic = "force-dynamic";

export default async function MemberSettingsPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) redirect("/login?next=/member/settings");

  const db = getDb();
  const rows = await db.select().from(user).where(eq(user.id, sessionUser.id)).limit(1);
  const u = rows[0];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-muted-foreground">Account and notification preferences.</p>
      </div>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-heading text-xl font-bold">Account</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Name</dt><dd className="mt-0.5 font-semibold">{u?.name ?? sessionUser.name}</dd></div>
          <div><dt className="text-muted-foreground">Email</dt><dd className="mt-0.5 font-semibold break-all">{u?.email ?? sessionUser.email}</dd></div>
          <div><dt className="text-muted-foreground">Email verified</dt><dd className="mt-0.5 font-semibold">{u?.emailVerified ? "Yes" : "No"}</dd></div>
          <div><dt className="text-muted-foreground">Member since</dt><dd className="mt-0.5 font-semibold">{u ? formatDate(u.createdAt) : "—"}</dd></div>
        </dl>
        <p className="mt-5 text-xs text-muted-foreground">
          To change your name, email, or password, use your account provider settings or contact NAPPD support.
        </p>
      </section>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-heading text-xl font-bold">Notifications</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          You receive in-app notifications for membership decisions, event reminders, and announcements.
          Email notifications can be managed through your email preferences once configured by the membership team.
        </p>
      </section>

      <section className="rounded-lg border border-destructive/30 bg-card p-6">
        <h2 className="font-heading text-xl font-bold text-destructive">Sign out</h2>
        <p className="mt-2 text-sm text-muted-foreground">End your session on this device.</p>
        <div className="mt-4">
          <SignOutButton
            redirectTo="/"
            label="Sign out"
            className="border-destructive/50 px-4 py-2 text-destructive hover:bg-destructive/10"
          />
        </div>
      </section>
    </div>
  );
}
