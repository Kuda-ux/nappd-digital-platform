"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/server/permissions";
import { reviewApplication, type ReviewAction } from "@/server/services/membership";

const actionSchema = z.object({
  applicationId: z.string().uuid(),
  action: z.enum(["approve", "decline", "request_info", "start_review"]),
  reason: z.string().max(2000).optional(),
  infoNote: z.string().max(2000).optional(),
});

export async function reviewMembershipApplication(formData: FormData) {
  const parsed = actionSchema.safeParse({
    applicationId: formData.get("applicationId"),
    action: formData.get("action"),
    reason: formData.get("reason") ?? undefined,
    infoNote: formData.get("infoNote") ?? undefined,
  });
  if (!parsed.success) return { ok: false as const, error: "Invalid request." };

  const actor = await requirePermission("membership.approve").catch((e) => {
    if (e.message === "UNAUTHENTICATED") throw new Error("UNAUTHENTICATED");
    throw new Error("FORBIDDEN");
  });

  try {
    const result = await reviewApplication({
      applicationId: parsed.data.applicationId,
      action: parsed.data.action as ReviewAction,
      actorUserId: actor.id,
      actorEmail: actor.email,
      reason: parsed.data.reason,
      infoNote: parsed.data.infoNote,
    });
    revalidatePath("/admin/membership/applications");
    revalidatePath(`/admin/membership/applications/${parsed.data.applicationId}`);
    return { ok: true as const, ...result };
  } catch (err) {
    return { ok: false as const, error: err instanceof Error ? err.message : "Action failed." };
  }
}
