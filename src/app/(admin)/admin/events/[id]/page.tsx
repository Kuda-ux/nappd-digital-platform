import { getDb } from "@/db";
import { events, eventRegistrations } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { formatDateTime, formatDate } from "@/lib/utils";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EventForm } from "./event-form";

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
      <div>
        <Link href="/admin/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All events
        </Link>
        <h1 className="mt-3 font-heading text-3xl font-bold">{isNew ? "New event" : event!.title}</h1>
        <p className="mt-1 text-muted-foreground">
          {isNew ? "Create an event for the public events calendar." : `Slug: ${event!.slug} · Created ${formatDate(event!.createdAt)}`}
        </p>
      </div>

      <EventForm event={event} />

      {!isNew && (
        <section className="rounded-lg border border-border bg-card p-6">
          <h2 className="font-heading text-xl font-bold">
            Registrations ({registrations.filter((r) => r.status !== "cancelled").length})
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Name</th>
                  <th className="px-4 py-3 text-left font-semibold">Contact</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-left font-semibold">Accommodation request</th>
                  <th className="px-4 py-3 text-left font-semibold">Registered</th>
                </tr>
              </thead>
              <tbody>
                {registrations.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">No registrations yet.</td></tr>
                )}
                {registrations.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-semibold">
                      {r.guestName ?? "Member"}
                      {r.memberId && <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">Member</span>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{r.guestEmail ?? "—"}<br />{r.guestPhone ?? ""}</td>
                    <td className="px-4 py-3 capitalize">{r.status}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.accommodationRequest ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
