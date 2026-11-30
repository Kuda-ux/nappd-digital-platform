import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

/**
 * Serverless-friendly Neon client. Uses the pooled DATABASE_URL.
 * All repository/service code must go through this module — never
 * construct ad-hoc connections.
 */
export function getDb() {
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set it in .env.local (see .env.example)."
    );
  }
  const sql = neon(connectionString);
  return drizzle(sql, { schema });
}

export type Database = ReturnType<typeof getDb>;
export { schema };
