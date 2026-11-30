import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const provinces = pgTable(
  "provinces",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull().unique(),
    code: text("code").notNull().unique(), // e.g. "HA" for Harare
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("provinces_name_idx").on(t.name)]
);

export const districts = pgTable(
  "districts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provinceId: uuid("province_id")
      .notNull()
      .references(() => provinces.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("districts_province_name_unique").on(t.provinceId, t.name),
    index("districts_province_idx").on(t.provinceId),
  ]
);

/** Zimbabwe's ten provinces — seeded reference data. */
export const ZIMBABWE_PROVINCES = [
  { name: "Bulawayo", code: "BU" },
  { name: "Harare", code: "HA" },
  { name: "Manicaland", code: "MA" },
  { name: "Mashonaland Central", code: "MC" },
  { name: "Mashonaland East", code: "ME" },
  { name: "Mashonaland West", code: "MW" },
  { name: "Masvingo", code: "MV" },
  { name: "Matabeleland North", code: "MN" },
  { name: "Matabeleland South", code: "MS" },
  { name: "Midlands", code: "MI" },
] as const;
