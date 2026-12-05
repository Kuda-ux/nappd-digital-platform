"use client";

import { useState, useTransition } from "react";
import { updateSetting } from "./actions";
import { formatDateTime } from "@/lib/utils";
import { Input } from "@/components/ui/field";

export function SettingRow({
  id,
  settingKey,
  value,
  isPublic,
  updatedAt,
}: {
  id: string;
  settingKey: string;
  value: unknown;
  isPublic: boolean;
  updatedAt: Date;
}) {
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  const display = typeof value === "string" ? value : JSON.stringify(value);

  return (
    <tr className="border-b border-border last:border-0 align-top">
      <td className="px-4 py-3">
        <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-bold">{settingKey}</code>
      </td>
      <td className="px-4 py-3">
        {editing ? (
          <form
            className="flex items-center gap-2"
            action={(fd) => {
              startTransition(async () => {
                const res = await updateSetting(fd);
                if (res.ok) {
                  setEditing(false);
                  setSaved(true);
                  setTimeout(() => setSaved(false), 3000);
                }
              });
            }}
          >
            <input type="hidden" name="id" value={id} />
            <Input name="value" defaultValue={display} className="w-72 py-1.5 text-xs" />
            <button type="submit" disabled={pending} className="rounded-md bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground disabled:opacity-50">
              {pending ? "…" : "Save"}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
              Cancel
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="block max-w-md truncate text-left font-mono text-xs hover:text-primary"
            title={display}
          >
            {display}
          </button>
        )}
        {saved && <span className="ml-2 text-xs font-semibold text-success">Saved</span>}
      </td>
      <td className="px-4 py-3">
        <span className={isPublic ? "text-success" : "text-muted-foreground"}>{isPublic ? "Yes" : "No"}</span>
      </td>
      <td className="px-4 py-3 text-muted-foreground">{formatDateTime(updatedAt)}</td>
    </tr>
  );
}
