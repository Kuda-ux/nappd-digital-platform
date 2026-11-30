"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/field";

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted — awaiting review",
  under_review: "Under review",
  info_requested: "More information requested",
  approved: "Approved",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

export function StatusLookup({ initialRef }: { initialRef: string }) {
  const [ref, setRef] = useState(initialRef);
  const [result, setResult] = useState<{ status: string; submittedAt?: string } | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    const res = await fetch(`/api/membership/status?ref=${encodeURIComponent(ref.trim())}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.found) {
      setResult(data);
    } else {
      setError("No application found for that reference. Check the reference and try again.");
    }
    setLoading(false);
  }

  return (
    <div className="rounded-lg border border-border bg-card p-7">
      <form onSubmit={lookup} className="flex gap-3">
        <div className="flex-1">
          <Field label="Application reference" htmlFor="ref" required>
            <Input id="ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. NAPPD-2026-000123" required />
          </Field>
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={loading} className="rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
            {loading ? "Checking…" : "Check"}
          </button>
        </div>
      </form>
      {error && <p className="mt-4 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {result && (
        <div className="mt-6 rounded-md border border-border bg-muted/40 p-5" role="status">
          <p className="text-sm text-muted-foreground">Application <span className="font-mono font-semibold">{ref.trim().toUpperCase()}</span></p>
          <p className="mt-1 font-heading text-xl font-bold text-primary">{STATUS_LABELS[result.status] ?? result.status}</p>
          {result.submittedAt && <p className="mt-1 text-sm text-muted-foreground">Submitted {new Date(result.submittedAt).toLocaleDateString("en-ZW")}</p>}
        </div>
      )}
    </div>
  );
}
