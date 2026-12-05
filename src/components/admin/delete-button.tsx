"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

export function DeleteButton({
  action,
  id,
  label,
}: {
  action: (id: string) => Promise<{ ok: boolean; error?: string }>;
  id: string;
  label: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  if (!confirming) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirming(true)}
        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10"
        title={`Delete ${label}`}
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError("");
          startTransition(async () => {
            const res = await action(id);
            if (res.ok) {
              router.refresh();
            } else {
              setError(res.error ?? "Delete failed.");
              setConfirming(false);
            }
          });
        }}
        className="rounded-md bg-destructive px-2 py-1 text-xs font-semibold text-white hover:bg-destructive/90 disabled:opacity-50"
      >
        {pending ? "Deleting…" : `Delete ${label}?`}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="rounded-md border border-border px-2 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted"
      >
        Cancel
      </button>
      {error && <span className="text-xs text-destructive">{error}</span>}
    </span>
  );
}
