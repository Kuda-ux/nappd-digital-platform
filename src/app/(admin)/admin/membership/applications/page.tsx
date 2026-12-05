import Link from "next/link";
import { Inbox } from "lucide-react";
import { getDb } from "@/db";
import {
  membershipApplications,
  membershipCategories,
  provinces,
  districts,
} from "@/db/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import {
  PageHeader,
  FilterTabs,
  DataTable,
  Th,
  Td,
  Tr,
  StatusBadge,
  EmptyState,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();

  const conditions = status ? [eq(membershipApplications.status, status as never)] : [];
  const rows = await db
    .select({
      app: membershipApplications,
      category: membershipCategories,
      province: provinces,
      district: districts,
    })
    .from(membershipApplications)
    .leftJoin(membershipCategories, eq(membershipApplications.categoryId, membershipCategories.id))
    .leftJoin(provinces, eq(membershipApplications.provinceId, provinces.id))
    .leftJoin(districts, eq(membershipApplications.districtId, districts.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(membershipApplications.createdAt))
    .limit(100);

  const counts = await db
    .select({ status: membershipApplications.status, c: sql<number>`count(*)` })
    .from(membershipApplications)
    .groupBy(membershipApplications.status);

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);

  const tabs = [
    { value: "", label: "All", count: counts.reduce((a, b) => a + Number(b.c), 0) },
    { value: "submitted", label: "Submitted", count: countFor("submitted") },
    { value: "under_review", label: "Under review", count: countFor("under_review") },
    { value: "info_requested", label: "Info requested", count: countFor("info_requested") },
    { value: "approved", label: "Approved", count: countFor("approved") },
    { value: "declined", label: "Declined", count: countFor("declined") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Membership applications"
        description="Review and decide on membership applications. Decisions are recorded in the audit log."
      />

      <FilterTabs basePath="/admin/membership/applications" tabs={tabs} active={status} />

      <DataTable
        minWidth="52rem"
        isEmpty={rows.length === 0}
        emptyColSpan={6}
        empty={
          <EmptyState
            icon={Inbox}
            title="No applications in this view"
            description="New membership applications will appear here for review."
          />
        }
        head={
          <>
            <Th>Reference</Th>
            <Th>Applicant</Th>
            <Th>Category</Th>
            <Th>Location</Th>
            <Th>Submitted</Th>
            <Th>Status</Th>
          </>
        }
      >
        {rows.map(({ app, category, province, district }) => (
          <Tr key={app.id}>
            <Td>
              <Link
                href={`/admin/membership/applications/${app.id}`}
                className="font-mono text-xs font-bold text-primary hover:underline"
              >
                {app.reference}
              </Link>
            </Td>
            <Td>
              <span className="font-semibold text-foreground">
                {app.applicantType === "organisation"
                  ? app.organisationName
                  : `${app.firstName ?? ""} ${app.lastName ?? ""}`.trim() || "—"}
              </span>
              <span className="block text-xs text-muted-foreground">{app.email}</span>
            </Td>
            <Td className="text-muted-foreground">{category?.name ?? "—"}</Td>
            <Td className="text-muted-foreground">
              {[district?.name, province?.name].filter(Boolean).join(", ") || "—"}
            </Td>
            <Td className="text-muted-foreground">{app.submittedAt ? formatDate(app.submittedAt) : "—"}</Td>
            <Td>
              <StatusBadge status={app.status} />
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
