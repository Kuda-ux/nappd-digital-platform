import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  numeric,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { mediaAssets } from "./content";

export const donationStatusEnum = pgEnum("donation_status", [
  "created",
  "pending",
  "processing",
  "confirmed",
  "failed",
  "cancelled",
  "refunded",
  "reversed",
]);

export const donors = pgTable(
  "donors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    userId: text("user_id").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("donors_email_idx").on(t.email)]
);

export const donationCampaigns = pgTable(
  "donation_campaigns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    goalAmount: numeric("goal_amount", { precision: 14, scale: 2 }),
    currency: text("currency").notNull().default("USD"),
    imageMediaId: uuid("image_media_id").references(() => mediaAssets.id),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    // Fundraising copy must be approved — never fabricated progress
    approvedCopy: boolean("approved_copy").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("campaigns_active_idx").on(t.isActive)]
);

export const donationIntents = pgTable(
  "donation_intents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    campaignId: uuid("campaign_id").references(() => donationCampaigns.id),
    donorId: uuid("donor_id").references(() => donors.id),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    // Donor-entered contact captured at intent time (may be anonymous display)
    donorName: text("donor_name"),
    donorEmail: text("donor_email"),
    donorPhone: text("donor_phone"),
    isAnonymous: boolean("is_anonymous").notNull().default(false),
    message: text("message"),
    status: donationStatusEnum("status").notNull().default("created"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("donation_intents_status_idx").on(t.status), index("donation_intents_campaign_idx").on(t.campaignId)]
);

export const donations = pgTable(
  "donations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    intentId: uuid("intent_id")
      .notNull()
      .unique()
      .references(() => donationIntents.id),
    donorId: uuid("donor_id").references(() => donors.id),
    campaignId: uuid("campaign_id").references(() => donationCampaigns.id),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    status: donationStatusEnum("status").notNull().default("created"),
    // Verified-only confirmation timestamp — never set from a browser redirect alone
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    receiptNumber: text("receipt_number").unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("donations_status_idx").on(t.status),
    index("donations_campaign_idx").on(t.campaignId),
    index("donations_currency_idx").on(t.currency),
  ]
);

export const paymentProvidersEnum = pgEnum("payment_provider", [
  "paynow",
  "stripe",
  "manual",
  "none",
]);

export const paymentTransactions = pgTable(
  "payment_transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    donationId: uuid("donation_id")
      .notNull()
      .references(() => donations.id, { onDelete: "cascade" }),
    provider: paymentProvidersEnum("provider").notNull(),
    // Provider-side reference — unique per provider for idempotency
    providerReference: text("provider_reference"),
    status: donationStatusEnum("status").notNull().default("created"),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    // Raw provider payload retained for audit — never card data
    providerPayload: jsonb("provider_payload"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("payment_tx_provider_ref_unique").on(t.provider, t.providerReference),
    index("payment_tx_donation_idx").on(t.donationId),
    index("payment_tx_status_idx").on(t.status),
  ]
);

export const paymentEvents = pgTable(
  "payment_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => paymentTransactions.id, { onDelete: "cascade" }),
    // Provider callback/poll event — append-only for replay analysis
    eventType: text("event_type").notNull(),
    payload: jsonb("payload"),
    signatureValid: boolean("signature_valid"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payment_events_tx_idx").on(t.transactionId)]
);

export const donationReceipts = pgTable(
  "donation_receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    donationId: uuid("donation_id")
      .notNull()
      .references(() => donations.id, { onDelete: "cascade" }),
    receiptNumber: text("receipt_number").notNull().unique(),
    issuedAt: timestamp("issued_at", { withTimezone: true }).notNull().defaultNow(),
    emailedAt: timestamp("emailed_at", { withTimezone: true }),
  },
  (t) => [index("donation_receipts_donation_idx").on(t.donationId)]
);

export const reconciliationRecords = pgTable(
  "reconciliation_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: paymentProvidersEnum("provider").notNull(),
    periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
    periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
    matchedCount: integer("matched_count").notNull().default(0),
    unmatchedCount: integer("unmatched_count").notNull().default(0),
    notes: text("notes"),
    reconciledBy: text("reconciled_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reconciliation_provider_idx").on(t.provider, t.createdAt)]
);
