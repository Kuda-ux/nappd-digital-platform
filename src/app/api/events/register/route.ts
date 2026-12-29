import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { events, eventRegistrations, eventWaitlist, members, user } from "@/db/schema";
import { eq, and, or, gt, sql, count } from "drizzle-orm";
import { getSessionUser } from "@/server/permissions";
import { auth } from "@/lib/auth";

const schemaBody = z.object({
  eventId: z.string().uuid(),
  name: z.string().min(2).max(200),
  email: z.string().email(),
  phone: z.string().max(40).optional(),
  accommodationRequest: z.string().max(2000).optional(),
});

export async function POST(req: NextRequest) {
  const body = schemaBody.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Invalid registration details." }, { status: 400 });
  }
  const { eventId, name, email, phone, accommodationRequest } = body.data;

  try {
    const sessionUser = await getSessionUser();
    const db = getDb();

    const evRows = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
    const event = evRows[0];
    if (!event || event.status !== "published") {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    if (event.registrationClosesAt && event.registrationClosesAt < new Date()) {
      return NextResponse.json({ error: "Registration has closed." }, { status: 400 });
    }
    if (event.registrationOpensAt && event.registrationOpensAt > new Date()) {
      return NextResponse.json({ error: "Registration is not yet open." }, { status: 400 });
    }
    if (event.eligibility === "member_only" && !sessionUser) {
      return NextResponse.json({ error: "This event is for NAPPD members only." }, { status: 403 });
    }

    // Resolve memberId if the registrant is a member
    let memberId: string | null = null;
    if (sessionUser?.memberId) {
      const m = await db.select().from(members).where(eq(members.id, sessionUser.memberId)).limit(1);
      memberId = m[0]?.id ?? null;
    } else if (sessionUser) {
      const m = await db
        .select()
        .from(members)
        .where(or(eq(members.userId, sessionUser.id), eq(members.email, sessionUser.email)))
        .limit(1);
      memberId = m[0]?.id ?? null;
    }

    // Capacity check + insert. Sequential (neon-http has no transactions);
    // a tiny oversubscription race is possible under simultaneous signups.
    let waitlisted = false;
    let registrationId: string | undefined;
    if (event.capacity) {
      const [{ value }] = await db
        .select({ value: count() })
        .from(eventRegistrations)
        .where(and(eq(eventRegistrations.eventId, eventId), eq(eventRegistrations.status, "registered")));
      if (Number(value) >= event.capacity) {
        waitlisted = true;
      }
    }
    if (!waitlisted) {
      const [reg] = await db
        .insert(eventRegistrations)
        .values({
          eventId,
          memberId,
          userId: sessionUser?.id ?? null,
          guestName: memberId ? null : name,
          guestEmail: memberId ? null : email,
          guestPhone: memberId ? null : phone ?? null,
          accommodationRequest: accommodationRequest || null,
          status: "registered",
        })
        .onConflictDoNothing()
        .returning({ id: eventRegistrations.id });
      registrationId = reg?.id;
    }
    const result = { waitlisted, registrationId };

    if (result.waitlisted) {
      // Add to waitlist
      const [{ value: pos }] = await db
        .select({ value: count() })
        .from(eventWaitlist)
        .where(eq(eventWaitlist.eventId, eventId));
      await db.insert(eventWaitlist).values({
        eventId,
        memberId,
        userId: sessionUser?.id ?? null,
        guestEmail: memberId ? null : email,
        position: Number(pos) + 1,
      }).onConflictDoNothing();
      return NextResponse.json({ ok: true, waitlisted: true });
    }

    // Confirmation email (best-effort)
    const { sendEmail } = await import("@/server/services/email");
    await sendEmail({
      to: email,
      template: "event-confirmation",
      props: {
        name,
        eventTitle: event.title,
        eventDate: event.startAt.toLocaleString("en-ZW", { timeZone: "Africa/Harare" }),
      },
    }).catch(() => {});

    return NextResponse.json({ ok: true, waitlisted: false });
  } catch (err) {
    console.error("[events/register]", err);
    // Unique-violation → already registered
    if (String(err).includes("duplicate") || String(err).includes("unique")) {
      return NextResponse.json({ error: "You are already registered for this event." }, { status: 409 });
    }
    return NextResponse.json({ error: "Registration failed. Please try again." }, { status: 500 });
  }
}
