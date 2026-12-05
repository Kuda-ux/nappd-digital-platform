"use client";

import { useState, useTransition } from "react";
import { saveEvent } from "../actions";
import { Field, Input, Textarea, Select } from "@/components/ui/field";
import type { events } from "@/db/schema";

type Event = typeof events.$inferSelect;

function toLocalInput(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EventForm({ event }: { event: Event | null }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await saveEvent(fd);
      if (res && !res.ok) setError(res.error ?? "Save failed.");
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {event && <input type="hidden" name="id" value={event.id} />}

      <section className="rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)] p-6">
        <h2 className="font-heading text-lg font-bold">Details</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="title" required>
            <Input id="title" name="title" required defaultValue={event?.title ?? ""} />
          </Field>
          <Field label="Slug" htmlFor="slug" hint="Leave blank to generate from the title.">
            <Input id="slug" name="slug" defaultValue={event?.slug ?? ""} />
          </Field>
          <Field label="Event type" htmlFor="eventType" required>
            <Select id="eventType" name="eventType" defaultValue={event?.eventType ?? "other"}>
              {["workshop", "conference", "training", "webinar", "community_meeting", "advocacy_campaign", "awareness_event", "other"].map((t) => (
                <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
              ))}
            </Select>
          </Field>
          <Field label="Eligibility" htmlFor="eligibility" required>
            <Select id="eligibility" name="eligibility" defaultValue={event?.eligibility ?? "public"}>
              <option value="public">Public</option>
              <option value="member_only">Members only</option>
            </Select>
          </Field>
          <Field label="Start" htmlFor="startAt" required>
            <Input id="startAt" name="startAt" type="datetime-local" required defaultValue={toLocalInput(event?.startAt)} />
          </Field>
          <Field label="End" htmlFor="endAt">
            <Input id="endAt" name="endAt" type="datetime-local" defaultValue={toLocalInput(event?.endAt)} />
          </Field>
          <Field label="Venue" htmlFor="venue" hint="Leave blank for online-only events.">
            <Input id="venue" name="venue" defaultValue={event?.venue ?? ""} />
          </Field>
          <Field label="Capacity" htmlFor="capacity" hint="Leave blank for unlimited.">
            <Input id="capacity" name="capacity" type="number" min={1} defaultValue={event?.capacity ?? ""} />
          </Field>
          <Field label="Publication status" htmlFor="status" required>
            <Select id="status" name="status" defaultValue={event?.status ?? "draft"}>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </Select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
            <input type="checkbox" name="isOnline" defaultChecked={event?.isOnline ?? false} className="h-4 w-4 accent-primary" />
            Online event
          </label>
          <div className="sm:col-span-2">
            <Field label="Online meeting URL" htmlFor="onlineUrl" hint="Only shown to registered attendees.">
              <Input id="onlineUrl" name="onlineUrl" type="url" defaultValue={event?.onlineUrl ?? ""} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Description" htmlFor="description">
              <Textarea id="description" name="description" rows={6} defaultValue={event?.description ?? ""} />
            </Field>
          </div>
        </div>
      </section>

      {error && <p className="rounded-md bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {pending ? "Saving…" : event ? "Save changes" : "Create event"}
        </button>
      </div>
    </form>
  );
}
