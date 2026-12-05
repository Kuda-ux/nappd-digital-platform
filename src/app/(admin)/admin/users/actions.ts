"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { user, roles, userRoles } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { requirePermission } from "@/server/permissions";
import { logAudit } from "@/server/audit";

const assignSchema = z.object({
  userId: z.string().min(1),
  roleKey: z.string().min(1),
});

export async function assignUserRole(formData: FormData) {
  const parsed = assignSchema.safeParse({
    userId: formData.get("userId"),
    roleKey: formData.get("roleKey"),
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("users.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  const roleRows = await db.select().from(roles).where(eq(roles.key, parsed.data.roleKey as never)).limit(1);
  const role = roleRows[0];
  if (!role) return { ok: false as const, error: "Unknown role." };

  const targetRows = await db.select({ id: user.id }).from(user).where(eq(user.id, parsed.data.userId)).limit(1);
  if (!targetRows[0]) return { ok: false as const, error: "User not found." };

  const existing = await db
    .select()
    .from(userRoles)
    .where(and(eq(userRoles.userId, parsed.data.userId), eq(userRoles.roleId, role.id)))
    .limit(1);

  if (!existing[0]) {
    await db.insert(userRoles).values({
      userId: parsed.data.userId,
      roleId: role.id,
      grantedBy: actor.id,
    });
    await logAudit({
      actorUserId: actor.id,
      actorEmail: actor.email,
      action: "user.role_changed",
      resourceType: "user",
      resourceId: parsed.data.userId,
      metadata: { role: role.key, granted: true },
    });
  }

  revalidatePath("/admin/users");
  return { ok: true as const };
}

export async function revokeUserRole(formData: FormData) {
  const userId = formData.get("userId") as string;
  const roleId = formData.get("roleId") as string;
  if (!userId || !roleId) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("users.manage").catch((e) => {
    throw new Error(e.message === "UNAUTHENTICATED" ? "UNAUTHENTICATED" : "FORBIDDEN");
  });

  const db = getDb();
  await db
    .delete(userRoles)
    .where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)));

  await logAudit({
    actorUserId: actor.id,
    actorEmail: actor.email,
    action: "user.role_changed",
    resourceType: "user",
    resourceId: userId,
    metadata: { roleId, granted: false },
  });

  revalidatePath("/admin/users");
  return { ok: true as const };
}
