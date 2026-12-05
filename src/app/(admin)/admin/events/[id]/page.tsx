import { getDb } from "@/db";
import { events, eventRegistrations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatDateTime, formatDate } from "@/lib/utils";
import { notFound } from "next/navigation";
import { EventForm } from "./event-form";
import {
  DetailHeader,
  Card,
  CardHeader,
  DataTable,
  Th,
  Td,
  Tr,
  StatusBadge,
  EmptyState,
} from "@/components/admin/ui";
import { Ticket } from "lucide-react";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return [{ id: "new" }];
}

export default async function EventFormPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();
  const isNew = id === "new";

  let event: typeof events.$inferSelect | null = null;
  let registrations: (typeof eventRegistrations.$inferSelect)[] = [];

  if (!isNew) {
    const rows = await db.select().from(events).where(eq(events.id, id)).limit(1);
    event = rows[0] ?? null;
    if (!event) notFound();
    registrations = await db
      .select()
      .from(eventRegistrations)
      .where(eq(eventRegistrations.eventId, event.id))
      .orderBy(desc(eventRegistrations.createdAt))
      .limit(200);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <DetailHeader
        back={{ href: "/admin/events", label: "All events" }}
        title={isNew ? "New event" : event!.title}
        badges={event ? <StatusBadge status={event.status} /> : undefined}
        description={
          isNew
            ? "Create an event for the public events calendar."
            : `Slug: ${event!.slug} · Created ${formatDate(event!.createdAt)}`
        }
      />

      <EventForm event={event} />

      {!isNew && (
        <Card>
          <CardHeader
            title={`Registrations (${registrations.filter((r) => r.status !== "cancelled").length})`}
          />
          <DataTable
            bare
            minWidth="40rem"
            isEmpty={registrations.length === 0}
            emptyColSpan={5}
            empty={
              <EmptyState
                icon={Ticket}
                title="No registrations yet"
                description="Registrations will appear here as people sign up."
              />
            }
            head={
              <>
                <Th>Name</Th>
                <Th>Contact</Th>
                <Th>Status</Th>
                <Th>Accommodation request</Th>
                <Th>Registered</Th>
              </>
            }
          >
            {registrations.map((r) => (
              <Tr key={r.id}>
                <Td>
                  <span className="font-semibold">
                    {r.guestName ?? "Member"}
                    {r.memberId && (
                      <span className="ml-2 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                        Member
                      </span>
                    )}
                  </span>
                </Td>
                <Td className="text-muted-foreground">
                  {r.guestEmail ?? "—"}
                  <br />
                  {r.guestPhone ?? ""}
                </Td>
                <Td>
                  <StatusBadge status={r.status} />
                </Td>
                <Td className="text-muted-foreground">{r.accommodationRequest ?? "—"}</Td>
                <Td className="text-muted-foreground">{formatDateTime(r.createdAt)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Card>
      )}
    </div>
  );
}
