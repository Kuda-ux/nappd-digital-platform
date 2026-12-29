import { getDb } from "@/db";
import { siteSettings } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { SITE_CONTENT_KEYS } from "@/config/site-content";

/**
 * Returns the curated site-content strings (homepage hero, contact details,
 * social links, announcement). Missing keys are simply absent — callers fall
 * back to built-in defaults.
 */
export async function getSiteContent(): Promise<Record<string, string>> {
  const db = getDb();
  const rows = await db
    .select({ key: siteSettings.key, value: siteSettings.value })
    .from(siteSettings)
    .where(inArray(siteSettings.key, SITE_CONTENT_KEYS));

  const out: Record<string, string> = {};
  for (const r of rows) {
    const v = r.value;
    if (typeof v === "string") out[r.key] = v;
    else if (v != null) out[r.key] = String(v);
  }
  return out;
}
