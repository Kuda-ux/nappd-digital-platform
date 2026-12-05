import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { enquiries, enquiryNotes, user } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { formatDateTime } from "@/lib/utils";
import { EnquiryPanel } from "./enquiry-panel";
import { EnquiryEdit } from "./enquiry-edit";
import { DetailHeader, Card, CardHeader, StatusBadge } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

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
    <div className="mx-auto max-w-5xl space-y-6">
      <DetailHeader
        back={{ href: "/admin/enquiries", label: "Enquiry inbox" }}
        title={enquiry.subject}
        badges={<StatusBadge status={enquiry.status} />}
        description={
          <>
            Received {formatDateTime(enquiry.createdAt)} · Category:{" "}
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide">
              {enquiry.category}
            </span>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Message" />
          <div className="p-5">
            <dl className="grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Name</dt>
                <dd className="mt-0.5 font-semibold">{enquiry.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="mt-0.5 break-all font-semibold">{enquiry.email ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Phone</dt>
                <dd className="mt-0.5 font-semibold">{enquiry.phone ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Preferred contact</dt>
                <dd className="mt-0.5 font-semibold capitalize">{enquiry.preferredContact}</dd>
              </div>
            </dl>
            <div className="mt-5 whitespace-pre-wrap rounded-xl bg-muted/50 p-4 text-sm leading-relaxed">
              {enquiry.message}
            </div>
          </div>
        </Card>

        <aside className="space-y-4">
          <EnquiryPanel enquiryId={enquiry.id} status={enquiry.status} />
          <EnquiryEdit
            enquiry={{
              id: enquiry.id,
              name: enquiry.name,
              email: enquiry.email,
              phone: enquiry.phone,
              preferredContact: enquiry.preferredContact,
              subject: enquiry.subject,
              category: enquiry.category,
              message: enquiry.message,
            }}
          />
        </aside>
      </div>

      <Card>
        <CardHeader
          title="Internal notes"
          description="Visible to staff only — never shown to the enquirer."
        />
        <ul className="divide-y divide-border/50 px-5">
          {notes.length === 0 && (
            <li className="py-6 text-center text-sm text-muted-foreground">No notes yet.</li>
          )}
          {notes.map(({ note, authorName }) => (
            <li key={note.id} className="py-4">
              <p className="whitespace-pre-wrap text-sm">{note.note}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {authorName ?? "Staff"} · {formatDateTime(note.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
