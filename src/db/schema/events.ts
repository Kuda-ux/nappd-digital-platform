import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth";
import { mediaAssets, publicationStatusEnum } from "./content";
import { members } from "./membership";

export const eventTypeEnum = pgEnum("event_type", [
  "workshop",
  "conference",
  "training",
  "webinar",
  "community_meeting",
  "advocacy_campaign",
  "awareness_event",
  "other",
]);

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    eventType: eventTypeEnum("event_type").notNull().default("other"),
    featuredImageMediaId: uuid("featured_image_media_id").references(() => mediaAssets.id),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }),
    timezone: text("timezone").notNull().default("Africa/Harare"),
    venue: text("venue"),
    isOnline: boolean("is_online").notNull().default(false),
    onlineUrl: text("online_url"), // populated only for registrants when appropriate
    registrationOpensAt: timestamp("registration_opens_at", { withTimezone: true }),
    registrationClosesAt: timestamp("registration_closes_at", { withTimezone: true }),
    capacity: integer("capacity"),
    // member_only | public
    eligibility: text("eligibility").notNull().default("public"),
    status: publicationStatusEnum("status").notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("events_status_idx").on(t.status),
    index("events_start_idx").on(t.startAt),
    index("events_type_idx").on(t.eventType),
  ]
);

export const eventRegistrationStatusEnum = pgEnum("event_registration_status", [
  "registered",
  "waitlisted",
  "cancelled",
  "attended",
  "no_show",
]);

export const eventRegistrations = pgTable(
  "event_registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    memberId: uuid("member_id").references(() => members.id),
    userId: text("user_id").references(() => user.id),
    // For public (non-member) registrants
    guestName: text("guest_name"),
    guestEmail: text("guest_email"),
    guestPhone: text("guest_phone"),
    status: eventRegistrationStatusEnum("status").notNull().default("registered"),
    // Optional reasonable-accommodation request — never requires diagnosis
    accommodationRequest: text("accommodation_request"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Prevent duplicate registrations — separate partial unique indexes per identity type
    uniqueIndex("event_reg_member_unique")
      .on(t.eventId, t.memberId)
      .where(sql`member_id is not null and status <> 'cancelled'`),
    uniqueIndex("event_reg_user_unique")
      .on(t.eventId, t.userId)
      .where(sql`user_id is not null and status <> 'cancelled'`),
    uniqueIndex("event_reg_guest_unique")
      .on(t.eventId, t.guestEmail)
      .where(sql`guest_email is not null and status <> 'cancelled'`),
    index("event_registrations_event_idx").on(t.eventId, t.status),
    index("event_registrations_user_idx").on(t.userId),
  ]
);

export const eventWaitlist = pgTable(
  "event_waitlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    memberId: uuid("member_id").references(() => members.id),
    userId: text("user_id").references(() => user.id),
    guestEmail: text("guest_email"),
    position: integer("position").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("event_waitlist_event_idx").on(t.eventId, t.position)]
);

export const eventAttendance = pgTable(
  "event_attendance",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    registrationId: uuid("registration_id")
      .notNull()
      .references(() => eventRegistrations.id, { onDelete: "cascade" }),
    // Opaque, expiring token for optional QR check-in — never encodes personal data
    checkInToken: text("check_in_token"),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    markedBy: text("marked_by").references(() => user.id),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("event_attendance_registration_unique").on(t.registrationId),
    index("event_attendance_event_idx").on(t.eventId),
  ]
);

export const eventAccessibilityRequests = pgTable(
  "event_accessibility_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    registrationId: uuid("registration_id").references(() => eventRegistrations.id),
    // Restricted to designated staff
    requestDetails: text("request_details").notNull(),
    status: text("status").notNull().default("pending"), // pending | approved | declined
    handledBy: text("handled_by").references(() => user.id),
    handledAt: timestamp("handled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("event_accommodation_event_idx").on(t.eventId, t.status)]
);

