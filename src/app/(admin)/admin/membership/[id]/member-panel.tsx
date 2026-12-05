"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateMemberStatus, updateMemberDetails, deleteMember } from "../actions";
import { Field, Input, Select } from "@/components/ui/field";
import { Card } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";

const STATUSES = ["pending", "active", "lapsed", "suspended", "withdrawn"] as const;

export function MemberPanel({
  memberId,
  status,
  memberNumber,
  details,
  provinceOptions,
  districtOptions,
}: {
  memberId: string;
  status: string;
  memberNumber: string;
  details: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    provinceId: string;
    districtId: string;
    membershipExpiresAt: string;
  };
  provinceOptions: { id: string; name: string }[];
  districtOptions: { id: string; name: string; provinceId: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [newStatus, setNewStatus] = useState(status);
  const [reason, setReason] = useState("");
  const [editing, setEditing] = useState(false);
  const [provinceId, setProvinceId] = useState(details.provinceId);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function run(
    fn: (fd: FormData) => Promise<{ ok: boolean; error?: string }>,
    fd: FormData,
    successMsg: string,
    redirectTo?: string
  ) {
    setError("");
    setDone("");
    startTransition(async () => {
      const res = await fn(fd);
      if (res.ok) {
        if (redirectTo) {
          router.push(redirectTo);
          router.refresh();
          return;
        }
        setDone(successMsg);
        setEditing(false);
        router.refresh();
      } else {
        setError(res.error ?? "Action failed.");
      }
    });
  }

  const filteredDistricts = districtOptions.filter((d) => d.provinceId === provinceId);

  return (
    <div className="space-y-5">
      {/* Status management */}
      <Card className="p-5">
        <h3 className="font-heading font-bold">Membership status</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Current: <span className="font-bold capitalize">{status}</span>
        </p>
        <div className="mt-4 space-y-3">
          <Field label="New status" htmlFor="member-status">
            <Select
              id="member-status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Reason (optional, recorded in history)" htmlFor="member-reason">
            <Input
              id="member-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Annual renewal lapse"
            />
          </Field>
          <Button
            size="sm"
            disabled={pending || newStatus === status}
            onClick={() => {
              const fd = new FormData();
              fd.set("memberId", memberId);
              fd.set("status", newStatus);
              fd.set("reason", reason);
              run(updateMemberStatus, fd, `Status changed to ${newStatus}.`);
            }}
          >
            {pending ? "Saving…" : "Update status"}
          </Button>
        </div>
      </Card>

      {/* Edit details */}
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-bold">Edit details</h3>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-[13px] font-semibold text-primary hover:underline"
            >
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
              fd.set("memberId", memberId);
              run(updateMemberDetails, fd, "Member details updated.");
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name" htmlFor="m-first">
                <Input id="m-first" name="firstName" defaultValue={details.firstName} />
              </Field>
              <Field label="Last name" htmlFor="m-last">
                <Input id="m-last" name="lastName" defaultValue={details.lastName} />
              </Field>
            </div>
            <Field label="Email" htmlFor="m-email" required>
              <Input id="m-email" name="email" type="email" required defaultValue={details.email} />
            </Field>
            <Field label="Phone" htmlFor="m-phone">
              <Input id="m-phone" name="phone" defaultValue={details.phone} />
            </Field>
            <Field label="Province" htmlFor="m-province">
              <Select
                id="m-province"
                name="provinceId"
                value={provinceId}
                onChange={(e) => {
                  setProvinceId(e.target.value);
                  const fd = e.currentTarget.form;
                  const districtSelect = fd?.elements.namedItem("districtId") as HTMLSelectElement | null;
                  if (districtSelect) districtSelect.value = "";
                }}
              >
                <option value="">—</option>
                {provinceOptions.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="District" htmlFor="m-district">
              <Select id="m-district" name="districtId" defaultValue={details.districtId}>
                <option value="">—</option>
                {filteredDistricts.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Membership expires" htmlFor="m-expiry" hint="YYYY-MM-DD">
              <Input id="m-expiry" name="membershipExpiresAt" type="date" defaultValue={details.membershipExpiresAt} />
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
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Member no.</dt><dd className="font-mono text-xs font-bold">{memberNumber}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Email</dt><dd className="truncate font-semibold">{details.email}</dd></div>
          </dl>
        )}
      </Card>

      {/* Danger zone */}
      <Card className="border-destructive/30 p-5">
        <h3 className="font-heading font-bold text-destructive">Danger zone</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Deleting removes the membership record permanently. Members with event registrations cannot be deleted — set their status to Withdrawn instead.
        </p>
        <Button
          variant="destructive"
          size="sm"
          className="mt-3"
          disabled={pending}
          onClick={() => {
            if (!confirm(`Permanently delete member ${memberNumber}? This cannot be undone.`)) return;
            const fd = new FormData();
            fd.set("memberId", memberId);
            run(deleteMember, fd, "Member deleted.", "/admin/membership");
          }}
        >
          Delete member
        </Button>
      </Card>

      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {done && <p className="rounded-lg bg-success/10 p-3 text-sm font-medium text-success" role="status">{done}</p>}
    </div>
  );
}
