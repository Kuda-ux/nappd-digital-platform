import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, MapPin, Video, Users } from "lucide-react";
import { PageHeader } from "@/components/public/page-header";
import { getEventBySlug } from "@/server/repositories/public-content";
import { formatDateTime } from "@/lib/utils";
import { RegistrationForm } from "./registration-form";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const e = await getEventBySlug(slug);
  if (!e) return { title: "Event" };
  return {
    title: e.title,
    description: e.description?.slice(0, 160) ?? undefined,
    openGraph: { title: e.title, description: e.description?.slice(0, 160), type: "website" },
  };
}

export default async function EventDetailPage({ params }: Props) {
  const { slug } = await params;
  const e = await getEventBySlug(slug);
  if (!e) notFound();

  const registrationOpen =
    e.status === "published" &&
    (!e.registrationClosesAt || e.registrationClosesAt > new Date()) &&
    (!e.registrationOpensAt || e.registrationOpensAt <= new Date());

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description: e.description?.slice(0, 300),
    startDate: e.startAt.toISOString(),
    endDate: e.endAt?.toISOString(),
    eventStatus: "https://schema.org/EventScheduled",
    location: e.isOnline
      ? { "@type": "VirtualLocation", url: e.onlineUrl ?? undefined }
      : { "@type": "Place", name: e.venue ?? "Zimbabwe" },
    organizer: { "@type": "Organization", name: "NAPPD Zimbabwe" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHeader eyebrow={e.eventType.replace("_", " ")} title={e.title} />
      <div className="mx-auto grid max-w-[90rem] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Link href="/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All events
          </Link>
          <dl className="mt-6 grid gap-4 rounded-lg border border-border bg-card p-6 text-sm sm:grid-cols-2">
            <div className="flex gap-3"><CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" /><div><dt className="text-muted-foreground">Date & time</dt><dd className="font-semibold">{formatDateTime(e.startAt)}{e.endAt ? ` — ${formatDateTime(e.endAt)}` : ""} <span className="text-xs font-normal text-muted-foreground">({e.timezone})</span></dd></div></div>
            <div className="flex gap-3">{e.isOnline ? <Video className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" /> : <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />}<div><dt className="text-muted-foreground">{e.isOnline ? "Format" : "Venue"}</dt><dd className="font-semibold">{e.isOnline ? "Online" : e.venue ?? "TBC"}</dd></div></div>
            {e.capacity && <div className="flex gap-3"><Users className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" /><div><dt className="text-muted-foreground">Capacity</dt><dd className="font-semibold">{e.capacity} places</dd></div></div>}
            <div className="flex gap-3"><CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" /><div><dt className="text-muted-foreground">Eligibility</dt><dd className="font-semibold capitalize">{e.eligibility === "member_only" ? "NAPPD members only" : "Open to all"}</dd></div></div>
          </dl>
          {e.description && <div className="prose-nappd mt-8 text-foreground" dangerouslySetInnerHTML={{ __html: e.description }} />}
          {e.isOnline && (
            <p className="mt-6 rounded-md border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
              Online joining details will be shared with confirmed registrants before the event.
            </p>
          )}
        </div>

        <aside className="lg:col-span-1">
          <div className="sticky top-24 rounded-lg border border-border bg-card p-6">
            <h2 className="font-heading text-xl font-bold">Registration</h2>
            {registrationOpen ? (
              <RegistrationForm eventId={e.id} memberOnly={e.eligibility === "member_only"} />
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">
                {e.registrationClosesAt && e.registrationClosesAt < new Date()
                  ? "Registration for this event has closed."
                  : "Registration is not currently open."}
              </p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
