"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reviewMembershipApplication } from "../actions";
import { Field, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const ACTIONS = [
  { key: "start_review", label: "Start review", desc: "Mark as under review", cls: "border-border text-foreground hover:bg-muted" },
  { key: "request_info", label: "Request information", desc: "Ask applicant for more detail", cls: "border-accent/50 text-accent-foreground hover:bg-accent/10" },
  { key: "approve", label: "Approve", desc: "Create membership record", cls: "border-success/50 text-success hover:bg-success/10" },
  { key: "decline", label: "Decline", desc: "Decline application", cls: "border-destructive/50 text-destructive hover:bg-destructive/10" },
] as const;

export function ReviewPanel({ applicationId, status }: { applicationId: string; status: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [action, setAction] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const isTerminal = ["approved", "declined", "withdrawn"].includes(status);
  const needsNote = action === "request_info" || action === "decline" || action === "approve";

  function submit() {
    if (!action) return;
    setError("");
    setDone("");
    const fd = new FormData();
    fd.set("applicationId", applicationId);
    fd.set("action", action);
    if (action === "request_info") fd.set("infoNote", note);
    else if (action !== "start_review") fd.set("reason", note);
    startTransition(async () => {
      const res = await reviewMembershipApplication(fd);
      if (res.ok) {
        setDone(`Application ${res.status.replace("_", " ")}.`);
        setAction(null);
        setNote("");
        router.refresh();
      } else {
        setError(res.error ?? "Action failed.");
      }
    });
  }

  if (isTerminal) {
    return (
      <div className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-5">
        <h3 className="font-heading font-bold">Review closed</h3>
        <p className="mt-1 text-sm text-muted-foreground">This application is {status}. No further decisions can be made.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-5">
      <h3 className="font-heading text-lg font-bold">Review decision</h3>
      <div className="mt-4 grid gap-2">
        {ACTIONS.filter((a) => !(status === "under_review" && a.key === "start_review")).map((a) => (
          <button
            key={a.key}
            type="button"
            onClick={() => setAction(a.key)}
            className={cn(
              "rounded-md border px-4 py-3 text-left transition-colors",
              action === a.key ? "border-primary bg-primary/5 ring-1 ring-primary" : a.cls
            )}
          >
            <span className="block text-sm font-bold">{a.label}</span>
            <span className="block text-xs opacity-80">{a.desc}</span>
          </button>
        ))}
      </div>

      {action && needsNote && (
        <div className="mt-4">
          <Field
            label={action === "request_info" ? "Information requested (sent to applicant)" : "Reason / note (internal)"}
            htmlFor="review-note"
          >
            <Textarea id="review-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
          </Field>
        </div>
      )}

      {error && <p className="mt-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {done && <p className="mt-3 rounded-md bg-success/10 p-3 text-sm font-medium text-success" role="status">{done}</p>}

      {action && (
        <button
          type="button"
          onClick={submit}
          disabled={pending || (needsNote && !note.trim() && action === "request_info")}
          className="mt-4 w-full rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {pending ? "Processing…" : `Confirm: ${ACTIONS.find((a) => a.key === action)?.label}`}
        </button>
      )}
    </div>
  );
}
