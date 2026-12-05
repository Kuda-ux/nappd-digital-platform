"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateOrganisation, updateOrganisationStatus } from "../actions";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Card } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";

const STATUSES = ["pending", "active", "lapsed", "suspended", "withdrawn"] as const;
const ORG_TYPES = [
  "community_based_organisation",
  "non_profit",
  "faith_based",
  "professional_association",
  "public_institution",
  "other",
];

export function OrganisationPanel({
  organisation,
  status,
  provinceOptions,
  districtOptions,
}: {
  organisation: {
    id: string;
    name: string;
    shortName: string;
    organisationType: string;
    registrationNumber: string;
    provinceId: string;
    districtId: string;
    address: string;
    email: string;
    phone: string;
    website: string;
    description: string;
  };
  status: string;
  provinceOptions: { id: string; name: string }[];
  districtOptions: { id: string; name: string; provinceId: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [newStatus, setNewStatus] = useState(status);
  const [reason, setReason] = useState("");
  const [provinceId, setProvinceId] = useState(organisation.provinceId);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const filteredDistricts = districtOptions.filter((d) => d.provinceId === provinceId);

  function run(fn: (fd: FormData) => Promise<{ ok: boolean; error?: string }>, fd: FormData, msg: string) {
    setError("");
    setDone("");
    startTransition(async () => {
      const res = await fn(fd);
      if (res.ok) {
        setDone(msg);
        setEditing(false);
        router.refresh();
      } else {
        setError(res.error ?? "Action failed.");
      }
    });
  }

  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="font-heading font-bold">Membership status</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Current: <span className="font-bold capitalize">{status}</span>
        </p>
        <div className="mt-4 space-y-3">
          <Field label="New status" htmlFor="org-status">
            <Select id="org-status" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </Select>
          </Field>
          <Field label="Reason (optional)" htmlFor="org-reason">
            <Input id="org-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          <Button
            size="sm"
            disabled={pending || newStatus === status}
            onClick={() => {
              const fd = new FormData();
              fd.set("organisationId", organisation.id);
              fd.set("status", newStatus);
              fd.set("reason", reason);
              run(updateOrganisationStatus, fd, `Status changed to ${newStatus}.`);
            }}
          >
            {pending ? "Saving…" : "Update status"}
          </Button>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold">Edit organisation</h3>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} className="text-[13px] font-semibold text-primary hover:underline">
              Edit
            </button>
          )}
        </div>
        {editing ? (
          <form
            className="mt-4 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              fd.set("organisationId", organisation.id);
              run(updateOrganisation, fd, "Organisation updated.");
            }}
          >
            <Field label="Name" htmlFor="og-name" required>
              <Input id="og-name" name="name" required defaultValue={organisation.name} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Short name" htmlFor="og-short">
                <Input id="og-short" name="shortName" defaultValue={organisation.shortName} />
              </Field>
              <Field label="Type" htmlFor="og-type">
                <Select id="og-type" name="organisationType" defaultValue={organisation.organisationType}>
                  <option value="">—</option>
                  {ORG_TYPES.map((t) => (
                    <option key={t} value={t}>{t.replace(/_/g, " ")}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Registration number" htmlFor="og-reg">
              <Input id="og-reg" name="registrationNumber" defaultValue={organisation.registrationNumber} />
            </Field>
            <Field label="Province" htmlFor="og-province">
              <Select
                id="og-province"
                name="provinceId"
                value={provinceId}
                onChange={(e) => {
                  setProvinceId(e.target.value);
                  const sel = e.currentTarget.form?.elements.namedItem("districtId") as HTMLSelectElement | null;
                  if (sel) sel.value = "";
                }}
              >
                <option value="">—</option>
                {provinceOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="District" htmlFor="og-district">
              <Select id="og-district" name="districtId" defaultValue={organisation.districtId}>
                <option value="">—</option>
                {filteredDistricts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Address" htmlFor="og-address">
              <Input id="og-address" name="address" defaultValue={organisation.address} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Email" htmlFor="og-email">
                <Input id="og-email" name="email" type="email" defaultValue={organisation.email} />
              </Field>
              <Field label="Phone" htmlFor="og-phone">
                <Input id="og-phone" name="phone" defaultValue={organisation.phone} />
              </Field>
            </div>
            <Field label="Website" htmlFor="og-web">
              <Input id="og-web" name="website" type="url" defaultValue={organisation.website} />
            </Field>
            <Field label="Description" htmlFor="og-desc">
              <Textarea id="og-desc" name="description" rows={3} defaultValue={organisation.description} />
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
          <p className="mt-3 text-sm text-muted-foreground">
            {organisation.email ?? "No contact email"} · {organisation.phone ?? "no phone"}
          </p>
        )}
      </Card>

      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {done && <p className="rounded-lg bg-success/10 p-3 text-sm font-medium text-success" role="status">{done}</p>}
    </div>
  );
}
