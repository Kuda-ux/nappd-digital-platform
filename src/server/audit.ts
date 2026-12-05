import { getDb } from "@/db";
import { auditLogs, auditActionEnum } from "@/db/schema";

type AuditAction = (typeof auditActionEnum.enumValues)[number];

/** Record an audit log entry. Best-effort — never block the main operation. */
export async function logAudit(opts: {
  actorUserId?: string | null;
  actorEmail?: string | null;
  action: AuditAction;
  resourceType?: string;
  resourceId?: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    const db = getDb();
    await db.insert(auditLogs).values({
      actorUserId: opts.actorUserId ?? null,
      actorEmail: opts.actorEmail ?? null,
      action: opts.action,
      resourceType: opts.resourceType ?? null,
      resourceId: opts.resourceId ?? null,
      metadata: opts.metadata ?? null,
    });
  } catch {
    // Auditing must not break the underlying operation.
  }
}
