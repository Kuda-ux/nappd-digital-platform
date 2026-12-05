"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateEnquiry } from "../actions";
import { Field, Textarea } from "@/components/ui/field";

const NEXT: Record<string, { status: string; label: string }[]> = {
  new: [
    { status: "assigned", label: "Assign to me" },
    { status: "in_progress", label: "Start work" },
    { status: "resolved", label: "Mark resolved" },
    { status: "closed", label: "Close" },
  ],
  assigned: [
    { status: "in_progress", label: "Start work" },
    { status: "resolved", label: "Mark resolved" },
    { status: "closed", label: "Close" },
  ],
  in_progress: [
    { status: "resolved", label: "Mark resolved" },
    { status: "closed", label: "Close" },
  ],
  resolved: [{ status: "closed", label: "Close" }, { status: "in_progress", label: "Reopen" }],
  closed: [{ status: "in_progress", label: "Reopen" }],
};

export function EnquiryPanel({ enquiryId, status }: { enquiryId: string; status: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function run(fd: FormData, successMsg: string) {
    setError("");
    setDone("");
    fd.set("enquiryId", enquiryId);
    startTransition(async () => {
      const res = await updateEnquiry(fd);
      if (res.ok) {
        setDone(successMsg);
        setNote("");
        router.refresh();
      } else {
        setError(res.error ?? "Action failed.");
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-5">
        <h3 className="font-heading font-bold">Update status</h3>
        <div className="mt-3 grid gap-2">
          {(NEXT[status] ?? []).map((a) => (
            <button
              key={a.status}
              type="button"
              disabled={pending}
              onClick={() => {
                const fd = new FormData();
                fd.set("status", a.status);
                run(fd, `Status updated to ${a.status.replace("_", " ")}.`);
              }}
              className="rounded-md border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:border-primary hover:bg-primary/5 disabled:opacity-50"
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-5">
        <h3 className="font-heading font-bold">Add internal note</h3>
        <div className="mt-3">
          <Field label="Note" htmlFor="enquiry-note">
            <Textarea
              id="enquiry-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="e.g. Spoke to enquirer by phone…"
            />
          </Field>
          <button
            type="button"
            disabled={pending || !note.trim()}
            onClick={() => {
              const fd = new FormData();
              fd.set("note", note);
              run(fd, "Note added.");
            }}
            className="mt-3 w-full rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Add note"}
          </button>
        </div>
      </div>

      {error && <p className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {done && <p className="rounded-md bg-success/10 p-3 text-sm font-medium text-success" role="status">{done}</p>}
    </div>
  );
}
