/**
 * Database alignment tests — verifies the schema and seed data that the
 * portals depend on actually exist in the connected database.
 *
 * Requires DATABASE_URL (loaded from .env.local). Skipped when absent.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { sql } from "drizzle-orm";

try {
  process.loadEnvFile(".env.local");
} catch {
  // env may already be set
}

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("database alignment", () => {
  let db: Awaited<ReturnType<typeof import("@/db").getDb>>;

  beforeAll(async () => {
    const mod = await import("@/db");
    db = mod.getDb();
  });

  async function count(table: string) {
    const res = await db.execute(sql.raw(`select count(*)::int as c from "${table}"`));
    return Number((res.rows[0] as { c: number }).c);
  }

  it("core tables exist and are seeded", async () => {
    // Seeded reference data must be present for forms/dropdowns to work
    expect(await count("provinces")).toBeGreaterThanOrEqual(10);
    expect(await count("roles")).toBeGreaterThanOrEqual(12);
    expect(await count("permissions")).toBeGreaterThanOrEqual(20);
    expect(await count("membership_categories")).toBeGreaterThanOrEqual(4);
    expect(await count("resource_categories")).toBeGreaterThanOrEqual(3);
    expect(await count("post_categories")).toBeGreaterThanOrEqual(3);
    expect(await count("thematic_areas")).toBeGreaterThanOrEqual(4);
    expect(await count("site_settings")).toBeGreaterThanOrEqual(5);
    expect(await count("user")).toBeGreaterThanOrEqual(1); // dev admin
  });

  it("content tables have published demo rows", async () => {
    expect(await count("programmes")).toBeGreaterThanOrEqual(1);
    expect(await count("events")).toBeGreaterThanOrEqual(1);
    expect(await count("posts")).toBeGreaterThanOrEqual(1);
    expect(await count("resources")).toBeGreaterThanOrEqual(1);
  });

  it("enum values used by the app exist in Postgres", async () => {
    const res = await db.execute(sql`
      select t.typname, e.enumlabel
      from pg_type t join pg_enum e on e.enumtypid = t.oid
      where t.typname in ('application_status','member_status','publication_status','donation_status','event_type','programme_status','membership_category','audit_action')
      order by t.typname, e.enumsortorder
    `);
    const byType = new Map<string, Set<string>>();
    for (const r of res.rows as { typname: string; enumlabel: string }[]) {
      if (!byType.has(r.typname)) byType.set(r.typname, new Set());
      byType.get(r.typname)!.add(r.enumlabel);
    }
    const expectValues = (type: string, values: string[]) => {
      const got = byType.get(type);
      expect(got, `enum ${type} missing`).toBeDefined();
      for (const v of values) expect(got!.has(v), `${type} missing '${v}'`).toBe(true);
    };
    expectValues("application_status", ["draft", "submitted", "under_review", "info_requested", "approved", "declined", "withdrawn"]);
    expectValues("member_status", ["pending", "active", "lapsed", "suspended", "withdrawn"]);
    expectValues("publication_status", ["draft", "scheduled", "published", "archived"]);
    expectValues("donation_status", ["created", "pending", "processing", "confirmed", "failed", "cancelled", "refunded", "reversed"]);
    expectValues("event_type", ["workshop", "conference", "training", "webinar", "community_meeting", "advocacy_campaign", "awareness_event", "other"]);
    expectValues("programme_status", ["planned", "active", "completed", "suspended"]);
  });

  it("columns used by admin/member UIs exist", async () => {
    const res = await db.execute(sql`
      select table_name, column_name from information_schema.columns
      where table_schema = 'public'
        and (table_name, column_name) in (
          ('membership_applications','info_requested_note'),
          ('membership_applications','decision_reason'),
          ('membership_applications','reviewed_by'),
          ('members','member_number'),
          ('members','membership_expires_at'),
          ('enquiries','assigned_to'),
          ('enquiries','resolved_at'),
          ('events','eligibility'),
          ('events','is_online'),
          ('resources','access_level'),
          ('resources','download_count'),
          ('donations','receipt_number'),
          ('donations','confirmed_at'),
          ('programmes','publication_status'),
          ('programmes','thematic_area_id'),
          ('site_settings','is_public'),
          ('user_roles','scope_organisation_id'),
          ('audit_logs','actor_email'),
          ('membership_status_history','changed_by')
        )
    `);
    expect(res.rows.length).toBe(19);
  });
});
