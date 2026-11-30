"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field, Input, Textarea } from "@/components/ui/field";

export function RegistrationForm({ eventId, memberOnly }: { eventId: string; memberOnly: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/events/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId,
        name: fd.get("name"),
        email: fd.get("email"),
        phone: fd.get("phone"),
        accommodationRequest: fd.get("accommodationRequest"),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setStatus("done");
      setMessage(data.waitlisted ? "You have been added to the waiting list." : "Registration confirmed. Check your email for details.");
    } else {
      setStatus("error");
      setMessage(data.error ?? "Registration failed. Please try again.");
    }
  }

  if (status === "done") {
    return <p className="mt-4 rounded-md bg-success/10 p-4 text-sm font-medium text-success" role="status">{message}</p>;
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-4">
      {memberOnly && (
        <p className="rounded-md bg-warning/10 p-3 text-sm text-warning">
          This event is for NAPPD members. <a href="/login" className="font-bold underline">Sign in</a> or <a href="/membership/apply" className="font-bold underline">apply for membership</a>.
        </p>
      )}
      <Field label="Full name" htmlFor="reg-name" required>
        <Input id="reg-name" name="name" required autoComplete="name" />
      </Field>
      <Field label="Email" htmlFor="reg-email" required>
        <Input id="reg-email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Phone (optional)" htmlFor="reg-phone">
        <Input id="reg-phone" name="phone" type="tel" autoComplete="tel" />
      </Field>
      <Field label="Accessibility or accommodation request (optional)" htmlFor="reg-acc" hint="Tell us how we can make this event accessible to you. You do not need to share medical information.">
        <Textarea id="reg-acc" name="accommodationRequest" rows={3} />
      </Field>
      {status === "error" && <p className="text-sm font-medium text-destructive" role="alert">{message}</p>}
      <button type="submit" disabled={status === "submitting"} className="w-full rounded-md bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
        {status === "submitting" ? "Registering…" : "Register for event"}
      </button>
    </form>
  );
}
