"use client";

import { useState } from "react";
import { Field, Input, Select, Textarea } from "@/components/ui/field";

const CATEGORIES = [
  "general", "membership", "partnership", "media", "programme", "feedback", "other",
];

export function EnquiryForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setError("");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setStatus("done");
    } else {
      setStatus("error");
      setError(data.error ?? "Something went wrong. Please try again.");
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-lg border border-success/30 bg-success/5 p-6" role="status">
        <h3 className="font-heading text-lg font-bold text-success">Enquiry received</h3>
        <p className="mt-2 text-sm text-foreground">
          Thank you for contacting NAPPD. We have received your enquiry and will
          respond as soon as possible.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Your name" htmlFor="enq-name" required>
        <Input id="enq-name" name="name" required autoComplete="name" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" htmlFor="enq-email" required>
          <Input id="enq-email" name="email" type="email" required autoComplete="email" />
        </Field>
        <Field label="Phone (optional)" htmlFor="enq-phone">
          <Input id="enq-phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Subject" htmlFor="enq-subject" required>
          <Input id="enq-subject" name="subject" required />
        </Field>
        <Field label="Category" htmlFor="enq-category" required>
          <Select id="enq-category" name="category" required defaultValue="general">
            {CATEGORIES.map((c) => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Message" htmlFor="enq-message" required>
        <Textarea id="enq-message" name="message" required rows={6} />
      </Field>
      <label className="flex items-start gap-3 text-sm text-foreground">
        <input type="checkbox" name="privacyAcknowledged" value="true" required className="mt-1 h-4 w-4 accent-primary" />
        <span>I have read the <a href="/privacy" className="font-semibold text-primary underline">privacy notice</a> and understand how NAPPD will handle my information.</span>
      </label>
      {status === "error" && <p className="text-sm font-medium text-destructive" role="alert">{error}</p>}
      <button type="submit" disabled={status === "submitting"} className="rounded-md bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
        {status === "submitting" ? "Sending…" : "Send enquiry"}
      </button>
    </form>
  );
}
