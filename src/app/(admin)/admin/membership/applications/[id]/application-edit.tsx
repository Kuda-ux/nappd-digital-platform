"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateApplication, deleteApplication } from "../actions";
import { Field, Input, Select } from "@/components/ui/field";
import { Card, CardHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";

export function ApplicationEdit({
  application,
  provinceOptions,
  districtOptions,
  canDelete,
}: {
  application: {
    id: string;
    reference: string;
    applicantType: string;
    firstName: string | null;
    lastName: string | null;
    organisationName: string | null;
    email: string;
    phone: string | null;
    preferredContact: string;
    provinceId: string | null;
    districtId: string | null;
    postalAddress: string | null;
    organisationType: string | null;
    registrationNumber: string | null;
    interests: string[];
  };
  provinceOptions: { id: string; name: string }[];
  districtOptions: { id: string; name: string; provinceId: string }[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [provinceId, setProvinceId] = useState(application.provinceId ?? "");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const filteredDistricts = districtOptions.filter((d) => d.provinceId === provinceId);
  const isOrg = application.applicantType === "organisation";

  return (
    <Card>
      <CardHeader
        title="Staff adjustments"
        description="Correct applicant details or remove this application."
        action={
          !editing ? (
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit details
            </Button>
          ) : undefined
        }
      />
      <div className="p-5">
        {editing ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              const fd = new FormData(e.currentTarget);
              fd.set("applicationId", application.id);
              startTransition(async () => {
                const res = await updateApplication(fd);
                if (res.ok) {
                  setDone("Application updated.");
                  setEditing(false);
                  router.refresh();
                } else {
                  setError(res.error ?? "Update failed.");
                }
              });
            }}
          >
            <input type="hidden" name="applicantType" value={application.applicantType} />
            <div className="grid gap-4 sm:grid-cols-2">
              {!isOrg ? (
                <>
                  <Field label="First name" htmlFor="ae-first">
                    <Input id="ae-first" name="firstName" defaultValue={application.firstName ?? ""} />
                  </Field>
                  <Field label="Last name" htmlFor="ae-last">
                    <Input id="ae-last" name="lastName" defaultValue={application.lastName ?? ""} />
                  </Field>
                </>
              ) : (
                <div className="sm:col-span-2">
                  <Field label="Organisation name" htmlFor="ae-org" required>
                    <Input id="ae-org" name="organisationName" required defaultValue={application.organisationName ?? ""} />
                  </Field>
                </div>
              )}
              <Field label="Email" htmlFor="ae-email" required>
                <Input id="ae-email" name="email" type="email" required defaultValue={application.email} />
              </Field>
              <Field label="Phone" htmlFor="ae-phone">
                <Input id="ae-phone" name="phone" defaultValue={application.phone ?? ""} />
              </Field>
              <Field label="Preferred contact" htmlFor="ae-pref">
                <Select id="ae-pref" name="preferredContact" defaultValue={application.preferredContact}>
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                  <option value="whatsapp">WhatsApp</option>
                </Select>
              </Field>
              <Field label="Province" htmlFor="ae-province">
                <Select
                  id="ae-province"
                  name="provinceId"
                  value={provinceId}
                  onChange={(e) => setProvinceId(e.target.value)}
                >
                  <option value="">—</option>
                  {provinceOptions.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="District" htmlFor="ae-district">
                <Select id="ae-district" name="districtId" defaultValue={application.districtId ?? ""}>
                  <option value="">—</option>
                  {filteredDistricts.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </Select>
              </Field>
              {isOrg && (
                <>
                  <Field label="Organisation type" htmlFor="ae-orgtype">
                    <Input id="ae-orgtype" name="organisationType" defaultValue={application.organisationType ?? ""} />
                  </Field>
                  <Field label="Registration number" htmlFor="ae-reg">
                    <Input id="ae-reg" name="registrationNumber" defaultValue={application.registrationNumber ?? ""} />
                  </Field>
                </>
              )}
              <div className="sm:col-span-2">
                <Field label="Postal address" htmlFor="ae-postal">
                  <Input id="ae-postal" name="postalAddress" defaultValue={application.postalAddress ?? ""} />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Interests (comma-separated)" htmlFor="ae-interests">
                  <Input id="ae-interests" name="interests" defaultValue={application.interests.join(", ")} />
                </Field>
              </div>
            </div>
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {canDelete
                ? "Approved applications are locked — manage the member record instead."
                : "This application can be edited or deleted while it is undecided."}
            </p>
            {canDelete && (
              <Button
                variant="destructive"
                size="sm"
                disabled={pending}
                onClick={() => {
                  if (!confirm(`Delete application ${application.reference}? This cannot be undone.`)) return;
                  const fd = new FormData();
                  fd.set("applicationId", application.id);
                  startTransition(async () => {
                    const res = await deleteApplication(fd);
                    if (res.ok) {
                      router.push("/admin/membership/applications");
                      router.refresh();
                    } else {
                      setError(res.error ?? "Delete failed.");
                    }
                  });
                }}
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete application
              </Button>
            )}
          </div>
        )}
        {error && <p className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
        {done && <p className="mt-3 rounded-lg bg-success/10 p-3 text-sm font-medium text-success" role="status">{done}</p>}
      </div>
    </Card>
  );
}
