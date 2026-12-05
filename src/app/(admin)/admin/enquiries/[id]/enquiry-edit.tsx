"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateEnquiryDetails, deleteEnquiry } from "../actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Card } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";

const CATEGORIES = ["general", "membership", "programmes", "donations", "media", "complaint", "other"];

export function EnquiryEdit({
  enquiry,
}: {
  enquiry: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    preferredContact: string;
    subject: string;
    category: string;
    message: string;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-heading font-bold">Enquiry content</h3>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
        )}
      </div>

      {editing ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            const fd = new FormData(e.currentTarget);
            fd.set("enquiryId", enquiry.id);
            startTransition(async () => {
              const res = await updateEnquiryDetails(fd);
              if (res.ok) {
                setDone("Enquiry updated.");
                setEditing(false);
                router.refresh();
              } else {
                setError(res.error ?? "Update failed.");
              }
            });
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name" htmlFor="eq-name" required>
              <Input id="eq-name" name="name" required defaultValue={enquiry.name} />
            </Field>
            <Field label="Email" htmlFor="eq-email">
              <Input id="eq-email" name="email" type="email" defaultValue={enquiry.email ?? ""} />
            </Field>
            <Field label="Phone" htmlFor="eq-phone">
              <Input id="eq-phone" name="phone" defaultValue={enquiry.phone ?? ""} />
            </Field>
            <Field label="Preferred contact" htmlFor="eq-pref">
              <Select id="eq-pref" name="preferredContact" defaultValue={enquiry.preferredContact}>
                <option value="email">Email</option>
                <option value="phone">Phone</option>
                <option value="whatsapp">WhatsApp</option>
              </Select>
            </Field>
            <Field label="Subject" htmlFor="eq-subject" required>
              <Input id="eq-subject" name="subject" required defaultValue={enquiry.subject} />
            </Field>
            <Field label="Category" htmlFor="eq-category">
              <Select id="eq-category" name="category" defaultValue={enquiry.category}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Message" htmlFor="eq-message" required>
            <Textarea id="eq-message" name="message" required rows={5} defaultValue={enquiry.message} />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="mt-3 space-y-3">
          <Button
            variant="destructive"
            size="sm"
            disabled={pending}
            onClick={() => {
              if (!confirm("Permanently delete this enquiry and its notes?")) return;
              const fd = new FormData();
              fd.set("enquiryId", enquiry.id);
              startTransition(async () => {
                const res = await deleteEnquiry(fd);
                if (res.ok) {
                  router.push("/admin/enquiries");
                  router.refresh();
                } else {
                  setError(res.error ?? "Delete failed.");
                }
              });
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete enquiry
          </Button>
        </div>
      )}

      {error && <p className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {done && <p className="mt-3 rounded-lg bg-success/10 p-3 text-sm font-medium text-success" role="status">{done}</p>}
    </Card>
  );
}
