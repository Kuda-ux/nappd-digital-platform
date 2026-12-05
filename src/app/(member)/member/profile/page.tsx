import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/permissions";
import { getDb } from "@/db";
import { members, membershipCategories, provinces, districts, memberOrganisations } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MemberProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/member/profile");

  const db = getDb();
  const rows = await db
    .select({
      member: members,
      category: membershipCategories,
      province: provinces,
      district: districts,
      org: memberOrganisations,
    })
    .from(members)
    .leftJoin(membershipCategories, eq(members.categoryId, membershipCategories.id))
    .leftJoin(provinces, eq(members.provinceId, provinces.id))
    .leftJoin(districts, eq(members.districtId, districts.id))
    .leftJoin(memberOrganisations, eq(members.organisationId, memberOrganisations.id))
    .where(or(eq(members.userId, user.id), eq(members.email, user.email)))
    .limit(1);
  const row = rows[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold">Profile</h1>
        <p className="mt-1 text-muted-foreground">Your account and membership details.</p>
      </div>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-heading text-xl font-bold">Account</h2>
        <dl className="mt-4 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Name</dt><dd className="mt-0.5 font-semibold">{user.name}</dd></div>
          <div><dt className="text-muted-foreground">Email</dt><dd className="mt-0.5 font-semibold break-all">{user.email}</dd></div>
        </dl>
      </section>

      {row ? (
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">Membership record</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Member number</dt><dd className="mt-0.5 font-mono font-bold">{row.member.memberNumber}</dd></div>
            <div><dt className="text-muted-foreground">Category</dt><dd className="mt-0.5 font-semibold">{row.category?.name ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">Status</dt><dd className="mt-0.5 font-semibold capitalize">{row.member.status}</dd></div>
            <div><dt className="text-muted-foreground">Member since</dt><dd className="mt-0.5 font-semibold">{row.member.joinedAt ? formatDate(row.member.joinedAt) : "—"}</dd></div>
            <div><dt className="text-muted-foreground">Phone</dt><dd className="mt-0.5 font-semibold">{row.member.phone ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">Location</dt><dd className="mt-0.5 font-semibold">{[row.district?.name, row.province?.name].filter(Boolean).join(", ") || "—"}</dd></div>
            {row.org && (
              <div className="sm:col-span-2"><dt className="text-muted-foreground">Organisation</dt><dd className="mt-0.5 font-semibold">{row.org.name}</dd></div>
            )}
          </dl>
          <p className="mt-5 text-xs text-muted-foreground">
            To update your details, contact the membership team via the <a href="/contact" className="font-semibold text-primary hover:underline">contact page</a>.
          </p>
        </section>
      ) : (
        <section className="rounded-lg border border-dashed border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">No membership record yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            If your application was approved, your membership record will appear here. Otherwise, you can{" "}
            <a href="/membership/apply" className="font-semibold text-primary hover:underline">apply for membership</a>.
          </p>
        </section>
      )}
    </div>
  );
}
