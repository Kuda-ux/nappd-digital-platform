import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getDb } from "@/db";
import { enquiries, enquiryNotes, user } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { formatDateTime, cn } from "@/lib/utils";
import { EnquiryPanel } from "./enquiry-panel";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  new: "bg-info/10 text-info",
  assigned: "bg-warning/10 text-warning",
  in_progress: "bg-accent/20 text-accent-foreground",
  resolved: "bg-success/10 text-success",
  closed: "bg-muted text-muted-foreground",
};

export default async function EnquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();

  const rows = await db.select().from(enquiries).where(eq(enquiries.id, id)).limit(1);
  const enquiry = rows[0];
  if (!enquiry) notFound();

  const notes = await db
    .select({ note: enquiryNotes, authorName: user.name })
    .from(enquiryNotes)
    .leftJoin(user, eq(enquiryNotes.authorId, user.id))
    .where(eq(enquiryNotes.enquiryId, id))
    .orderBy(asc(enquiryNotes.createdAt));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link href="/admin/enquiries" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Enquiry inbox
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">{enquiry.subject}</h1>
          <span className={cn("rounded-full px-3 py-1 text-xs font-bold capitalize", STATUS_STYLES[enquiry.status] ?? "bg-muted")}>
            {enquiry.status.replace("_", " ")}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Received {formatDateTime(enquiry.createdAt)} · Category: {enquiry.category}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-lg border border-border bg-card p-6 lg:col-span-2">
          <h2 className="font-heading text-xl font-bold">Message</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Name</dt><dd className="mt-0.5 font-semibold">{enquiry.name}</dd></div>
            <div><dt className="text-muted-foreground">Email</dt><dd className="mt-0.5 font-semibold break-all">{enquiry.email ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">Phone</dt><dd className="mt-0.5 font-semibold">{enquiry.phone ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">Preferred contact</dt><dd className="mt-0.5 font-semibold capitalize">{enquiry.preferredContact}</dd></div>
          </dl>
          <div className="mt-5 whitespace-pre-wrap rounded-md bg-muted/50 p-4 text-sm leading-relaxed">{enquiry.message}</div>
        </section>

        <aside className="space-y-4">
          <EnquiryPanel enquiryId={enquiry.id} status={enquiry.status} />
        </aside>
      </div>

      <section className="rounded-lg border border-border bg-card p-6">
        <h2 className="font-heading text-xl font-bold">Internal notes</h2>
        <p className="mt-1 text-xs text-muted-foreground">Visible to staff only — never shown to the enquirer.</p>
        <ul className="mt-4 space-y-3">
          {notes.length === 0 && <li className="text-sm text-muted-foreground">No notes yet.</li>}
          {notes.map(({ note, authorName }) => (
            <li key={note.id} className="rounded-md border border-border bg-muted/30 p-4">
              <p className="whitespace-pre-wrap text-sm">{note.note}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {authorName ?? "Staff"} · {formatDateTime(note.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
