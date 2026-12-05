"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb } from "@/db";
import { events } from "@/db/schema";
import { eq } from "drizzle-orm";
import { slugify } from "@/lib/utils";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const EVENT_TYPES = ["workshop", "conference", "training", "webinar", "community_meeting", "advocacy_campaign", "awareness_event", "other"] as const;
const STATUSES = ["draft", "scheduled", "published", "archived"] as const;

const eventSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().min(3).max(300),
  slug: z.string().max(300).optional(),
  description: z.string().max(20000).optional(),
  eventType: z.enum(EVENT_TYPES),
  startAt: z.string().min(1),
  endAt: z.string().optional(),
  venue: z.string().max(300).optional(),
  isOnline: z.boolean(),
  onlineUrl: z.string().max(500).optional(),
  capacity: z.coerce.number().int().positive().max(100000).optional(),
  eligibility: z.enum(["public", "member_only"]),
  status: z.enum(STATUSES),
});

function parseFormData(formData: FormData) {
  return eventSchema.safeParse({
    id: (formData.get("id") as string) || undefined,
    title: formData.get("title"),
    slug: (formData.get("slug") as string) || undefined,
    description: (formData.get("description") as string) || undefined,
    eventType: formData.get("eventType"),
    startAt: formData.get("startAt"),
    endAt: (formData.get("endAt") as string) || undefined,
    venue: (formData.get("venue") as string) || undefined,
    isOnline: formData.get("isOnline") === "on",
    onlineUrl: (formData.get("onlineUrl") as string) || undefined,
    capacity: formData.get("capacity") || undefined,
    eligibility: formData.get("eligibility"),
    status: formData.get("status"),
  });
}

export async function saveEvent(formData: FormData) {
  const parsed = parseFormData(formData);
  if (!parsed.success) return { ok: false as const, error: "Please check the form fields." };

  const actor = await requirePermission("events.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const d = parsed.data;
  const slug = d.slug?.trim() || slugify(d.title);
  const db = getDb();

  const values = {
    title: d.title.trim(),
    slug,
    description: d.description?.trim() || null,
    eventType: d.eventType,
    startAt: new Date(d.startAt),
    endAt: d.endAt ? new Date(d.endAt) : null,
    venue: d.venue?.trim() || null,
    isOnline: d.isOnline,
    onlineUrl: d.isOnline ? d.onlineUrl?.trim() || null : null,
    capacity: d.capacity ?? null,
    eligibility: d.eligibility,
    status: d.status,
    publishedAt: d.status === "published" ? new Date() : null,
    updatedAt: new Date(),
  };

  let eventId = d.id;
  if (d.id) {
    const existing = await db.select({ publishedAt: events.publishedAt }).from(events).where(eq(events.id, d.id)).limit(1);
    const keepPublishedAt = d.status === "published" ? (existing[0]?.publishedAt ?? new Date()) : null;
    await db.update(events).set({ ...values, publishedAt: keepPublishedAt }).where(eq(events.id, d.id));
  } else {
    const [created] = await db.insert(events).values({ ...values, createdBy: actor.id }).returning({ id: events.id });
    eventId = created.id;
  }

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "content.published",
    resourceType: "event",
    resourceId: eventId,
    metadata: { title: d.title, status: d.status },
  });

  revalidatePath("/admin/events");
  revalidatePath("/events");
  redirect("/admin/events");
}

export async function deleteEvent(id: string) {
  if (!z.string().uuid().safeParse(id).success) return { ok: false as const, error: "Invalid event." };
  const actor = await requirePermission("events.manage").catch(() => null);
  if (!actor) return { ok: false as const, error: "You do not have permission to delete events." };
  const db = getDb();
  const deleted = await db.delete(events).where(eq(events.id, id)).returning({ id: events.id });
  if (!deleted.length) return { ok: false as const, error: "Event not found." };
  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "record.deleted",
    resourceType: "event",
    resourceId: id,
  });
  revalidatePath("/admin/events");
  revalidatePath("/events");
  return { ok: true as const };
}
