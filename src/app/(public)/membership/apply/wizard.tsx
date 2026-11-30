"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type Category = { id: string; key: string; name: string; requiresOrganisation: boolean };
type Province = { id: string; name: string };

const STEPS = ["Category", "Details", "Location & interests", "Declarations", "Review"];

export function MembershipWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<{ id: string; name: string }[]>([]);
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  const [form, setForm] = useState({
    categoryId: "",
    applicantType: "individual",
    firstName: "", lastName: "", organisationName: "",
    email: "", phone: "", preferredContact: "email",
    provinceId: "", districtId: "", postalAddress: "",
    organisationType: "", registrationNumber: "", interests: [] as string[],
    declarationAccepted: false, privacyAcknowledged: false,
  });

  // Load categories + provinces once
  useEffect(() => {
    fetch("/api/membership/options")
      .then((r) => r.json())
      .then((d) => {
        setCategories(d.categories ?? []);
        setProvinces(d.provinces ?? []);
      })
      .catch(() => {});
  });

  const selectedCategory = categories.find((c) => c.id === form.categoryId);
  const isOrg = selectedCategory?.requiresOrganisation || form.applicantType === "organisation";

  async function loadDistricts(provinceId: string) {
    setForm((f) => ({ ...f, provinceId, districtId: "" }));
    setDistricts([]);
    if (!provinceId) return;
    const res = await fetch(`/api/membership/districts?provinceId=${provinceId}`);
    const d = await res.json();
    setDistricts(d.districts ?? []);
  }

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function next() {
    setError("");
    // Basic per-step validation
    if (step === 0 && !form.categoryId) return setError("Please select a membership category.");
    if (step === 1) {
      if (!form.email) return setError("Email is required.");
      if (isOrg && !form.organisationName) return setError("Organisation name is required.");
      if (!isOrg && (!form.firstName || !form.lastName)) return setError("First and last name are required.");
    }
    if (step === 2 && !form.provinceId) return setError("Please select a province.");
    if (step === 3 && (!form.declarationAccepted || !form.privacyAcknowledged))
      return setError("Please accept the declarations and privacy notice to continue.");
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function submit() {
    setStatus("submitting");
    setError("");
    const res = await fetch("/api/membership/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setReference(data.reference ?? "");
      setStatus("done");
    } else {
      setStatus("error");
      setError(data.error ?? "Submission failed. Please try again.");
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-lg border border-success/30 bg-success/5 p-8 text-center" role="status">
        <h2 className="font-heading text-2xl font-bold text-success">Application submitted</h2>
        <p className="mt-3 text-foreground">
          Thank you. Your application reference is{" "}
          <strong className="font-mono">{reference}</strong>. Keep this safe —
          you can check your application status at any time.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => router.push(`/membership/status?ref=${encodeURIComponent(reference)}`)} className="rounded-md bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">
            Check status
          </button>
          <button onClick={() => router.push("/")} className="rounded-md border border-border px-5 py-2.5 text-sm font-bold hover:bg-muted">
            Back to home
          </button>
        </div>
      </div>
    );
  }

  const INTERESTS = ["peer_support", "advocacy", "training", "events", "volunteering", "research", "youth"];

  return (
    <div className="rounded-lg border border-border bg-card p-6 sm:p-8">
      {/* Stepper */}
      <ol className="mb-8 flex flex-wrap gap-2" aria-label="Application steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-2">
            <span className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold",
              i === step ? "bg-primary text-primary-foreground" : i < step ? "bg-success text-white" : "bg-muted text-muted-foreground"
            )} aria-current={i === step ? "step" : undefined}>{i + 1}</span>
            <span className={cn("text-xs font-semibold", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
            {i < STEPS.length - 1 && <span className="mx-1 text-muted-foreground/40" aria-hidden="true">→</span>}
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-4">
          <Field label="I am applying as" htmlFor="applicantType" required>
            <Select id="applicantType" value={form.applicantType} onChange={(e) => set("applicantType", e.target.value)}>
              <option value="individual">An individual</option>
              <option value="organisation">An organisation</option>
            </Select>
          </Field>
          <Field label="Membership category" htmlFor="categoryId" required>
            <Select id="categoryId" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
              <option value="">Select a category…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-5 sm:grid-cols-2">
          {isOrg ? (
            <div className="sm:col-span-2">
              <Field label="Organisation name" htmlFor="orgName" required>
                <Input id="orgName" value={form.organisationName} onChange={(e) => set("organisationName", e.target.value)} required />
              </Field>
            </div>
          ) : (
            <>
              <Field label="First name" htmlFor="firstName" required><Input id="firstName" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required autoComplete="given-name" /></Field>
              <Field label="Last name" htmlFor="lastName" required><Input id="lastName" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} required autoComplete="family-name" /></Field>
            </>
          )}
          <Field label="Email" htmlFor="email" required hint="We will send your reference and updates to this address."><Input id="email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required autoComplete="email" /></Field>
          <Field label="Phone" htmlFor="phone"><Input id="phone" type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" /></Field>
          <Field label="Preferred contact method" htmlFor="prefContact">
            <Select id="prefContact" value={form.preferredContact} onChange={(e) => set("preferredContact", e.target.value)}>
              <option value="email">Email</option><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option>
            </Select>
          </Field>
          {isOrg && (
            <>
              <Field label="Organisation type" htmlFor="orgType"><Input id="orgType" value={form.organisationType} onChange={(e) => set("organisationType", e.target.value)} placeholder="e.g. CBO, NGO, faith-based" /></Field>
              <Field label="Registration number (if any)" htmlFor="regNum"><Input id="regNum" value={form.registrationNumber} onChange={(e) => set("registrationNumber", e.target.value)} /></Field>
            </>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Province" htmlFor="provinceId" required>
              <Select id="provinceId" value={form.provinceId} onChange={(e) => loadDistricts(e.target.value)} required>
                <option value="">Select province…</option>
                {provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
            <Field label="District" htmlFor="districtId">
              <Select id="districtId" value={form.districtId} onChange={(e) => set("districtId", e.target.value)} disabled={!form.provinceId}>
                <option value="">{form.provinceId ? "Select district…" : "Select province first"}</option>
                {districts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Postal address (optional)" htmlFor="postal"><Input id="postal" value={form.postalAddress} onChange={(e) => set("postalAddress", e.target.value)} /></Field>
          <fieldset>
            <legend className="text-sm font-semibold">Areas of interest (optional)</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {INTERESTS.map((i) => (
                <label key={i} className={cn("cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold capitalize transition-colors", form.interests.includes(i) ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary")}>
                  <input type="checkbox" className="sr-only" checked={form.interests.includes(i)} onChange={() => set("interests", form.interests.includes(i) ? form.interests.filter((x) => x !== i) : [...form.interests, i])} />
                  {i.replace("_", " ")}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <label className="flex items-start gap-3 rounded-md border border-border bg-muted/40 p-4 text-sm">
            <input type="checkbox" checked={form.declarationAccepted} onChange={(e) => set("declarationAccepted", e.target.checked)} className="mt-1 h-4 w-4 accent-primary" required />
            <span>I confirm the information provided is accurate and I understand membership is subject to NAPPD review and approval.</span>
          </label>
          <label className="flex items-start gap-3 rounded-md border border-border bg-muted/40 p-4 text-sm">
            <input type="checkbox" checked={form.privacyAcknowledged} onChange={(e) => set("privacyAcknowledged", e.target.checked)} className="mt-1 h-4 w-4 accent-primary" required />
            <span>I have read and accept the <a href="/privacy" className="font-semibold text-primary underline" target="_blank">privacy notice</a>.</span>
          </label>
          <p className="rounded-md bg-muted/60 p-4 text-sm text-muted-foreground">
            <strong>Privacy note:</strong> NAPPD does not ask for diagnosis, medical
            history, medication details or national identification documents as
            part of a standard membership application.
          </p>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <h3 className="font-heading text-lg font-bold">Review your application</h3>
          <dl className="grid gap-3 rounded-lg border border-border bg-muted/30 p-5 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Category</dt><dd className="font-semibold">{selectedCategory?.name ?? "—"}</dd></div>
            <div><dt className="text-muted-foreground">Name</dt><dd className="font-semibold">{isOrg ? form.organisationName : `${form.firstName} ${form.lastName}`}</dd></div>
            <div><dt className="text-muted-foreground">Email</dt><dd className="font-semibold">{form.email}</dd></div>
            <div><dt className="text-muted-foreground">Location</dt><dd className="font-semibold">{provinces.find((p) => p.id === form.provinceId)?.name ?? "—"}</dd></div>
          </dl>
        </div>
      )}

      {error && <p className="mt-4 text-sm font-medium text-destructive" role="alert">{error}</p>}

      <div className="mt-8 flex justify-between">
        <button type="button" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="rounded-md border border-border px-5 py-2.5 text-sm font-bold disabled:opacity-40">
          Back
        </button>
        {step < STEPS.length - 1 ? (
          <button type="button" onClick={next} className="rounded-md bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground hover:bg-primary/90">Continue</button>
        ) : (
          <button type="button" onClick={submit} disabled={status === "submitting"} className="rounded-md bg-accent px-6 py-2.5 text-sm font-bold text-accent-foreground hover:bg-accent/90 disabled:opacity-50">
            {status === "submitting" ? "Submitting…" : "Submit application"}
          </button>
        )}
      </div>
    </div>
  );
}
