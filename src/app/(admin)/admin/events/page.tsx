import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { getDb } from "@/db";
import { events, eventRegistrations } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDateTime, formatDate } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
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
import { DeleteButton } from "@/components/admin/delete-button";
import { deleteEvent } from "./actions";

export const dynamic = "force-dynamic";

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({
      event: events,
      regs: sql<number>`(select count(*) from ${eventRegistrations} where ${eventRegistrations.eventId} = ${events.id} and ${eventRegistrations.status} <> 'cancelled')`,
    })
    .from(events)
    .where(status ? eq(events.status, status as never) : undefined)
    .orderBy(desc(events.startAt))
    .limit(200);

  const counts = await db
    .select({ status: events.status, c: sql<number>`count(*)` })
    .from(events)
    .groupBy(events.status);

  const countFor = (s: string) => Number(counts.find((x) => x.status === s)?.c ?? 0);
  const upcoming = rows.filter((r) => r.event.startAt > now && r.event.status === "published").length;

  const tabs = [
    { value: "", label: "All", count: counts.reduce((a, b) => a + Number(b.c), 0) },
    { value: "draft", label: "Draft", count: countFor("draft") },
    { value: "scheduled", label: "Scheduled", count: countFor("scheduled") },
    { value: "published", label: "Published", count: countFor("published") },
    { value: "archived", label: "Archived", count: countFor("archived") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Events"
        description={`${rows.length} event(s) · ${upcoming} published and upcoming.`}
        actions={
          <ButtonLink href="/admin/events/new" size="sm">
            New event
          </ButtonLink>
        }
      />

      <FilterTabs basePath="/admin/events" tabs={tabs} active={status} />

      <DataTable
        minWidth="56rem"
        isEmpty={rows.length === 0}
        emptyColSpan={7}
        empty={
          <EmptyState
            icon={CalendarDays}
            title="No events yet"
            description="Create your first event to start accepting registrations."
            action={
              <ButtonLink href="/admin/events/new" size="sm">
                New event
              </ButtonLink>
            }
          />
        }
        head={
          <>
            <Th>Event</Th>
            <Th>When</Th>
            <Th>Venue</Th>
            <Th>Type</Th>
            <Th>Regs</Th>
            <Th>Status</Th>
            <Th className="text-right">Actions</Th>
          </>
        }
      >
        {rows.map(({ event, regs }) => (
          <Tr key={event.id}>
            <Td>
              <span className="font-semibold text-foreground">{event.title}</span>
              <span className="mt-1 flex flex-wrap gap-1">
                {event.isOnline && (
                  <span className="rounded-md bg-info/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-info">
                    Online
                  </span>
                )}
                {event.eligibility === "member_only" && (
                  <span className="rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0077a8]">
                    Members
                  </span>
                )}
              </span>
            </Td>
            <Td className="text-muted-foreground">
              {formatDateTime(event.startAt)}
              {event.endAt ? ` – ${formatDate(event.endAt)}` : ""}
            </Td>
            <Td className="text-muted-foreground">{event.venue ?? "—"}</Td>
            <Td className="capitalize text-muted-foreground">{event.eventType.replace("_", " ")}</Td>
            <Td className="font-semibold">
              {Number(regs)}
              {event.capacity ? <span className="font-normal text-muted-foreground"> / {event.capacity}</span> : null}
            </Td>
            <Td>
              <StatusBadge status={event.status} />
            </Td>
            <Td className="text-right">
              <span className="inline-flex items-center justify-end gap-2">
                <Link
                  href={`/admin/events/${event.id}`}
                  className="text-[13px] font-semibold text-primary hover:underline"
                >
                  Edit
                </Link>
                <DeleteButton action={deleteEvent} id={event.id} label="event" />
              </span>
            </Td>
          </Tr>
        ))}
      </DataTable>
    </div>
  );
}
