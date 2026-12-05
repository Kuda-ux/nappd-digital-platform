import { notFound } from "next/navigation";
import { getDb } from "@/db";
import {
  membershipApplications,
  membershipCategories,
  provinces,
  districts,
  members,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { formatDate, formatDateTime } from "@/lib/utils";
import { ReviewPanel } from "./review-panel";
import { ApplicationEdit } from "./application-edit";
import { getSessionUser, hasPermission } from "@/server/permissions";
import { DetailHeader, Card, CardHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ApplicationDetailPage({ params }: Props) {
  const { id } = await params;
  const db = getDb();
  const user = await getSessionUser();
  const canApprove = user ? await hasPermission(user.id, "membership.approve") : false;
  const canReview = user ? await hasPermission(user.id, "membership.review") : false;

  const rows = await db
    .select({ app: membershipApplications, category: membershipCategories, province: provinces, district: districts })
    .from(membershipApplications)
    .leftJoin(membershipCategories, eq(membershipApplications.categoryId, membershipCategories.id))
    .leftJoin(provinces, eq(membershipApplications.provinceId, provinces.id))
    .leftJoin(districts, eq(membershipApplications.districtId, districts.id))
    .where(eq(membershipApplications.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) notFound();
  const { app, category, province, district } = row;

  const memberRows = app.memberId
    ? await db.select().from(members).where(eq(members.id, app.memberId)).limit(1)
    : [];
  const member = memberRows[0] ?? null;

  const [provinceOptions, districtOptions] = await Promise.all([
    db.select({ id: provinces.id, name: provinces.name }).from(provinces).orderBy(provinces.sortOrder),
    db.select({ id: districts.id, name: districts.name, provinceId: districts.provinceId }).from(districts),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <DetailHeader
        back={{ href: "/admin/membership/applications", label: "All applications" }}
        title={app.reference}
        badges={<StatusBadge status={app.status} />}
        description={
          <>
            Submitted {app.submittedAt ? formatDateTime(app.submittedAt) : formatDate(app.createdAt)}
            {app.reviewedAt ? ` · Reviewed ${formatDateTime(app.reviewedAt)}` : ""}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Applicant details */}
        <Card className="lg:col-span-2">
          <CardHeader title="Applicant details" />
          <div className="p-5">
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <div><dt className="text-muted-foreground">Name</dt><dd className="mt-0.5 font-semibold">{app.applicantType === "organisation" ? app.organisationName : `${app.firstName ?? ""} ${app.lastName ?? ""}`.trim() || "—"}</dd></div>
              <div><dt className="text-muted-foreground">Type</dt><dd className="mt-0.5 font-semibold capitalize">{app.applicantType}</dd></div>
              <div><dt className="text-muted-foreground">Email</dt><dd className="mt-0.5 break-all font-semibold">{app.email}</dd></div>
              <div><dt className="text-muted-foreground">Phone</dt><dd className="mt-0.5 font-semibold">{app.phone ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Preferred contact</dt><dd className="mt-0.5 font-semibold capitalize">{app.preferredContact}</dd></div>
              <div><dt className="text-muted-foreground">Category</dt><dd className="mt-0.5 font-semibold">{category?.name ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">Province</dt><dd className="mt-0.5 font-semibold">{province?.name ?? "—"}</dd></div>
              <div><dt className="text-muted-foreground">District</dt><dd className="mt-0.5 font-semibold">{district?.name ?? "—"}</dd></div>
              {app.organisationType && <div><dt className="text-muted-foreground">Organisation type</dt><dd className="mt-0.5 font-semibold">{app.organisationType}</dd></div>}
              {app.registrationNumber && <div><dt className="text-muted-foreground">Registration no.</dt><dd className="mt-0.5 font-semibold">{app.registrationNumber}</dd></div>}
              {app.postalAddress && <div className="sm:col-span-2"><dt className="text-muted-foreground">Postal address</dt><dd className="mt-0.5 font-semibold">{app.postalAddress}</dd></div>}
              {app.interests?.length > 0 && (
                <div className="sm:col-span-2"><dt className="text-muted-foreground">Interests</dt><dd className="mt-0.5 font-semibold">{app.interests.join(", ")}</dd></div>
              )}
            </dl>
            <p className="mt-6 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground">
              Declaration accepted: {app.declarationAccepted ? "Yes" : "No"} · Privacy notice version: {app.privacyNoticeVersion ?? "—"}
            </p>
          </div>
        </Card>

        {/* Review panel */}
        <aside className="space-y-4">
          {member && (
            <div className="rounded-xl border border-success/30 bg-success/5 p-5">
              <h3 className="font-heading font-bold text-success">Member created</h3>
              <p className="mt-1 font-mono text-sm font-bold">{member.memberNumber}</p>
            </div>
          )}
          {app.infoRequestedNote && (
            <div className="rounded-xl border border-accent/40 bg-accent/10 p-5">
              <h3 className="font-heading font-bold">Info requested</h3>
              <p className="mt-1 text-sm">{app.infoRequestedNote}</p>
            </div>
          )}
          {app.decisionReason && (
            <Card className="p-5">
              <h3 className="font-heading font-bold">Decision note</h3>
              <p className="mt-1 text-sm text-muted-foreground">{app.decisionReason}</p>
            </Card>
          )}
          {canApprove ? (
            <ReviewPanel applicationId={app.id} status={app.status} />
          ) : (
            <Card className="p-5 text-sm text-muted-foreground">
              You have read-only access to applications. The <strong>membership.approve</strong> permission is required to make decisions.
            </Card>
          )}
        </aside>
      </div>

      {canReview && (
        <ApplicationEdit
          application={{
            id: app.id,
            reference: app.reference,
            applicantType: app.applicantType,
            firstName: app.firstName,
            lastName: app.lastName,
            organisationName: app.organisationName,
            email: app.email,
            phone: app.phone,
            preferredContact: app.preferredContact,
            provinceId: app.provinceId,
            districtId: app.districtId,
            postalAddress: app.postalAddress,
            organisationType: app.organisationType,
            registrationNumber: app.registrationNumber,
            interests: app.interests ?? [],
          }}
          provinceOptions={provinceOptions}
          districtOptions={districtOptions}
          canDelete={app.status !== "approved" && !app.memberId}
        />
      )}
    </div>
  );
}
