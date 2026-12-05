"use client";

import { useTransition } from "react";
import { assignUserRole } from "./actions";
import { Select } from "@/components/ui/field";

export function UserRoleControls({
  userId,
  availableRoles,
}: {
  userId: string;
  availableRoles: { key: string; name: string }[];
}) {
  const [pending, startTransition] = useTransition();

  return (
    <form
      action={(fd) => {
        startTransition(async () => {
          await assignUserRole(fd);
        });
      }}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="userId" value={userId} />
      <Select name="roleKey" className="w-44 py-1.5 text-xs" disabled={pending} defaultValue="">
        <option value="" disabled>Assign role…</option>
        {availableRoles.map((r) => (
          <option key={r.key} value={r.key}>{r.name}</option>
        ))}
      </Select>
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-border px-3 py-1.5 text-xs font-bold hover:bg-muted disabled:opacity-50"
      >
        {pending ? "…" : "Add"}
      </button>
    </form>
  );
}
