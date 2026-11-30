import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, MapPin, Video } from "lucide-react";
import { PageHeader } from "@/components/public/page-header";
import { getUpcomingEvents, getPastEvents } from "@/server/repositories/public-content";
import { formatDate, formatDateTime } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Events",
  description: "Upcoming NAPPD events — workshops, conferences, webinars and community meetings across Zimbabwe.",
};

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const [upcoming, past] = await Promise.all([getUpcomingEvents(12), getPastEvents(6)]);

  return (
    <>
      <PageHeader eyebrow="Get involved" title="Events" description="Workshops, conferences, trainings and community meetings — open to members and the public." />
      <section className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6">
        <h2 className="font-heading text-2xl font-bold">Upcoming events</h2>
        {upcoming.length === 0 ? (
          <p className="mt-6 rounded-lg border border-dashed border-border bg-card p-10 text-center text-muted-foreground">No upcoming events scheduled. Check back soon.</p>
        ) : (
          <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <li key={e.id}>
                <Link href={`/events/${e.slug}`} className="group flex h-full flex-col rounded-lg border border-border bg-card p-6 transition-shadow hover:shadow-md">
                  <p className="flex items-center gap-2 text-sm font-semibold text-secondary">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    {formatDateTime(e.startAt)}
                  </p>
                  <h3 className="mt-2 font-heading text-lg font-bold leading-snug text-foreground group-hover:text-primary">{e.title}</h3>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                    {e.isOnline ? <><Video className="h-4 w-4" aria-hidden="true" /> Online</> : <><MapPin className="h-4 w-4" aria-hidden="true" /> {e.venue ?? "Venue TBC"}</>}
                  </p>
                  <p className="mt-auto pt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground capitalize">{e.eventType.replace("_", " ")}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {past.length > 0 && (
          <div className="mt-16">
            <h2 className="font-heading text-2xl font-bold">Past events</h2>
            <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
              {past.map((e) => (
                <li key={e.id}>
                  <Link href={`/events/${e.slug}`} className="flex flex-col gap-1 p-5 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-heading font-bold text-foreground">{e.title}</h3>
                      <p className="text-sm text-muted-foreground">{formatDate(e.startAt)}</p>
                    </div>
                    <span className="text-sm font-semibold text-muted-foreground capitalize">{e.eventType.replace("_", " ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </>
  );
}
