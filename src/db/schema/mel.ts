import {
  pgTable,
  uuid,
  text,
  timestamp,
  numeric,
  boolean,
  jsonb,
  date,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { programmes } from "./programmes";
import { mediaAssets } from "./content";

export const indicators = pgTable(
  "indicators",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    description: text("description"),
    category: text("category"), // e.g. workshops, training, advocacy, resources, communities, policy
    unit: text("unit").notNull(), // "workshops", "participants", "engagements", "copies"
    measurementType: text("measurement_type").notNull().default("output"), // output | outcome
    programmeId: uuid("programme_id").references(() => programmes.id, { onDelete: "cascade" }),
    dataSource: text("data_source"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("indicators_programme_idx").on(t.programmeId), index("indicators_category_idx").on(t.category)]
);

export const reportingPeriods = pgTable(
  "reporting_periods",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(), // e.g. "Q1 2026", "2026 Annual"
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    status: text("status").notNull().default("open"), // open | closed
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("reporting_periods_dates_idx").on(t.startDate, t.endDate)]
);

export const indicatorTargets = pgTable(
  "indicator_targets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    indicatorId: uuid("indicator_id")
      .notNull()
      .references(() => indicators.id, { onDelete: "cascade" }),
    reportingPeriodId: uuid("reporting_period_id")
      .notNull()
      .references(() => reportingPeriods.id, { onDelete: "cascade" }),
    targetValue: numeric("target_value", { precision: 14, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("indicator_targets_unique").on(t.indicatorId, t.reportingPeriodId)]
);

export const indicatorResults = pgTable(
  "indicator_results",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    indicatorId: uuid("indicator_id")
      .notNull()
      .references(() => indicators.id, { onDelete: "cascade" }),
    reportingPeriodId: uuid("reporting_period_id")
      .notNull()
      .references(() => reportingPeriods.id, { onDelete: "cascade" }),
    actualValue: numeric("actual_value", { precision: 14, scale: 2 }).notNull(),
    notes: text("notes"),
    reportedBy: text("reported_by").references(() => user.id),
    // Verification distinguishes claimed vs verified figures
    verificationStatus: text("verification_status").notNull().default("unverified"), // unverified | verified | rejected
    verifiedBy: text("verified_by").references(() => user.id),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("indicator_results_unique").on(t.indicatorId, t.reportingPeriodId),
    index("indicator_results_period_idx").on(t.reportingPeriodId),
  ]
);

export const indicatorEvidence = pgTable(
  "indicator_evidence",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    resultId: uuid("result_id")
      .notNull()
      .references(() => indicatorResults.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id").references(() => mediaAssets.id),
    description: text("description"),
    uploadedBy: text("uploaded_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("indicator_evidence_result_idx").on(t.resultId)]
);

export const reportSnapshots = pgTable(
  "report_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    reportingPeriodId: uuid("reporting_period_id").references(() => reportingPeriods.id),
    // Frozen aggregate data captured at generation time
    data: jsonb("data").notNull(),
    generatedBy: text("generated_by").references(() => user.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("report_snapshots_period_idx").on(t.reportingPeriodId)]
);
