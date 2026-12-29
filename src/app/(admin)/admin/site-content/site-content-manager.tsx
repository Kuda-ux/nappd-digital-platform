"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  saveThematicArea,
  deleteThematicArea,
  saveImpactStat,
  deleteImpactStat,
  saveLeader,
  deleteLeader,
  savePartner,
  deletePartner,
} from "./actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, DataTable, Th, Td, Tr, EmptyState, StatusBadge } from "@/components/admin/ui";
import { Plus, Pencil, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "areas" | "stats" | "leaders" | "partners";

const inputCls =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";
const labelCls = "mb-1 block text-sm font-semibold text-foreground";

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

function Check({ name, defaultChecked, label }: { name: string; defaultChecked?: boolean; label: string }) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 rounded border-input accent-primary" />
      {label}
    </label>
  );
}

function SaveBar({ pending, onCancel, editing }: { pending: boolean; onCancel: () => void; editing?: boolean }) {
  return (
    <div className="flex items-center gap-3 border-t border-border/60 px-5 py-4">
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
        {editing ? "Save changes" : "Add"}
      </Button>
      <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
    </div>
  );
}

export function SiteContentManager({
  areas,
  stats,
  leaders,
  partners: partnerRows,
}: {
  areas: {
    id: string; name: string; slug: string; description: string | null;
    sortOrder: number; isActive: boolean;
  }[];
  stats: {
    id: string; label: string; value: number; prefix: string; suffix: string;
    description: string | null; sortOrder: number; verified: boolean; isActive: boolean;
  }[];
  leaders: {
    id: string; name: string; role: string; bio: string | null;
    order: number; isPublished: boolean; consentObtained: boolean;
  }[];
  partners: {
    id: string; name: string; websiteUrl: string | null; description: string | null;
    sortOrder: number; approvalStatus: string; isActive: boolean;
  }[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("areas");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Record<Tab, string | null>>({
    areas: null, stats: null, leaders: null, partners: null,
  });
  const [showForm, setShowForm] = useState<Record<Tab, boolean>>({
    areas: false, stats: false, leaders: false, partners: false,
  });

  function submit(action: (fd: FormData) => Promise<{ ok: boolean; error?: string }>) {
    return (fd: FormData) => {
      startTransition(async () => {
        const res = await action(fd);
        if (res.ok) {
          setError(null);
          setEditing((e) => ({ ...e, [tab]: null }));
          setShowForm((s) => ({ ...s, [tab]: false }));
          router.refresh();
        } else {
          setError(res.error ?? "Could not save.");
        }
      });
    };
  }

  function startEdit<T extends Tab>(t: T, id: string | null) {
    setEditing((e) => ({ ...e, [t]: id }));
    setShowForm((s) => ({ ...s, [t]: true }));
    setTab(t);
    setError(null);
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "areas", label: "Areas of work" },
    { key: "stats", label: "Impact statistics" },
    { key: "leaders", label: "Leadership" },
    { key: "partners", label: "Partners" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
              tab === t.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {error && <p className="rounded-lg bg-destructive/10 px-4 py-2 text-sm font-semibold text-destructive">{error}</p>}

      {/* ============ AREAS OF WORK ============ */}
      {tab === "areas" && (
        <Card>
          <CardHeader
            title="Areas of work"
            description="Shown in the 'Our areas of work' section on the homepage."
            action={
              <Button size="sm" onClick={() => startEdit("areas", null)}>
                <Plus className="mr-1 h-4 w-4" /> Add area
              </Button>
            }
          />
          {showForm.areas && (
            <form action={submit(saveThematicArea)} className="border-b border-border/60 p-5">
              <input type="hidden" name="id" value={editing.areas ?? ""} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name"><input name="name" required className={inputCls} defaultValue={areas.find((a) => a.id === editing.areas)?.name ?? ""} /></Field>
                <Field label="Sort order"><input name="sortOrder" type="number" min={0} className={inputCls} defaultValue={areas.find((a) => a.id === editing.areas)?.sortOrder ?? 0} /></Field>
                <Field label="Description" className="sm:col-span-2"><textarea name="description" rows={2} className={inputCls} defaultValue={areas.find((a) => a.id === editing.areas)?.description ?? ""} /></Field>
                <Check name="isActive" label="Visible on website" defaultChecked={areas.find((a) => a.id === editing.areas)?.isActive ?? true} />
              </div>
              <SaveBar pending={pending} editing={!!editing.areas} onCancel={() => { setShowForm((s) => ({ ...s, areas: false })); setEditing((e) => ({ ...e, areas: null })); }} />
            </form>
          )}
          {areas.length === 0 && !showForm.areas ? (
            <EmptyState title="No areas of work yet" description="Add the first area to display on the homepage." />
          ) : (
            <DataTable bare head={<><Th>Name</Th><Th>Description</Th><Th>Order</Th><Th>Status</Th><Th /></>}>
              {areas.map((a) => (
                <Tr key={a.id}>
                  <Td className="font-semibold">{a.name}</Td>
                  <Td className="max-w-xs truncate text-muted-foreground">{a.description ?? "—"}</Td>
                  <Td>{a.sortOrder}</Td>
                  <Td><StatusBadge status={a.isActive ? "active" : "inactive"} /></Td>
                  <Td className="text-right">
                    <button type="button" onClick={() => startEdit("areas", a.id)} className="mr-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <DeleteButton action={deleteThematicArea} id={a.id} label={a.name} />
                  </Td>
                </Tr>
              ))}
            </DataTable>
          )}
        </Card>
      )}

      {/* ============ IMPACT STATS ============ */}
      {tab === "stats" && (
        <Card>
          <CardHeader
            title="Impact statistics"
            description="Only verified, active statistics appear on the homepage. Mark 'Verified' only for figures confirmed by NAPPD."
            action={
              <Button size="sm" onClick={() => startEdit("stats", null)}>
                <Plus className="mr-1 h-4 w-4" /> Add statistic
              </Button>
            }
          />
          {showForm.stats && (
            <form action={submit(saveImpactStat)} className="border-b border-border/60 p-5">
              <input type="hidden" name="id" value={editing.stats ?? ""} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Label"><input name="label" required className={inputCls} defaultValue={stats.find((s) => s.id === editing.stats)?.label ?? ""} placeholder="e.g. Members reached" /></Field>
                <Field label="Value (whole number)"><input name="value" type="number" required min={0} className={inputCls} defaultValue={stats.find((s) => s.id === editing.stats)?.value ?? ""} /></Field>
                <Field label="Prefix (optional)"><input name="prefix" className={inputCls} defaultValue={stats.find((s) => s.id === editing.stats)?.prefix ?? ""} placeholder="e.g. 1" /></Field>
                <Field label="Suffix (optional)"><input name="suffix" className={inputCls} defaultValue={stats.find((s) => s.id === editing.stats)?.suffix ?? ""} placeholder="e.g. +" /></Field>
                <Field label="Description" className="sm:col-span-2"><input name="description" className={inputCls} defaultValue={stats.find((s) => s.id === editing.stats)?.description ?? ""} /></Field>
                <Field label="Sort order"><input name="sortOrder" type="number" min={0} className={inputCls} defaultValue={stats.find((s) => s.id === editing.stats)?.sortOrder ?? 0} /></Field>
                <div className="flex flex-wrap items-end gap-5 pb-1">
                  <Check name="verified" label="Verified" defaultChecked={stats.find((s) => s.id === editing.stats)?.verified ?? false} />
                  <Check name="isActive" label="Visible on website" defaultChecked={stats.find((s) => s.id === editing.stats)?.isActive ?? true} />
                </div>
              </div>
              <SaveBar pending={pending} editing={!!editing.stats} onCancel={() => { setShowForm((s) => ({ ...s, stats: false })); setEditing((e) => ({ ...e, stats: null })); }} />
            </form>
          )}
          {stats.length === 0 && !showForm.stats ? (
            <EmptyState title="No impact statistics yet" description="Add verified figures to build trust on the homepage." />
          ) : (
            <DataTable bare head={<><Th>Statistic</Th><Th>Display</Th><Th>Verified</Th><Th>Status</Th><Th /></>}>
              {stats.map((s) => (
                <Tr key={s.id}>
                  <Td className="font-semibold">{s.label}</Td>
                  <Td><code className="rounded bg-muted px-1.5 py-0.5 text-xs">{s.prefix}{s.value.toLocaleString()}{s.suffix}</code></Td>
                  <Td><StatusBadge status={s.verified ? "verified" : "pending"} /></Td>
                  <Td><StatusBadge status={s.isActive ? "active" : "inactive"} /></Td>
                  <Td className="text-right">
                    <button type="button" onClick={() => startEdit("stats", s.id)} className="mr-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <DeleteButton action={deleteImpactStat} id={s.id} label={s.label} />
                  </Td>
                </Tr>
              ))}
            </DataTable>
          )}
        </Card>
      )}

      {/* ============ LEADERSHIP ============ */}
      {tab === "leaders" && (
        <Card>
          <CardHeader
            title="Leadership profiles"
            description="Shown on the About page. Only tick 'Publish' for people who have given consent to be named publicly."
            action={
              <Button size="sm" onClick={() => startEdit("leaders", null)}>
                <Plus className="mr-1 h-4 w-4" /> Add profile
              </Button>
            }
          />
          {showForm.leaders && (
            <form action={submit(saveLeader)} className="border-b border-border/60 p-5">
              <input type="hidden" name="id" value={editing.leaders ?? ""} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><input name="name" required className={inputCls} defaultValue={leaders.find((l) => l.id === editing.leaders)?.name ?? ""} /></Field>
                <Field label="Role"><input name="role" required className={inputCls} defaultValue={leaders.find((l) => l.id === editing.leaders)?.role ?? ""} placeholder="e.g. Chairperson" /></Field>
                <Field label="Bio" className="sm:col-span-2"><textarea name="bio" rows={3} className={inputCls} defaultValue={leaders.find((l) => l.id === editing.leaders)?.bio ?? ""} /></Field>
                <Field label="Display order"><input name="order" type="number" min={0} className={inputCls} defaultValue={leaders.find((l) => l.id === editing.leaders)?.order ?? 0} /></Field>
                <div className="flex items-end pb-1">
                  <Check name="publish" label="Publish on website (consent obtained)" defaultChecked={leaders.find((l) => l.id === editing.leaders)?.isPublished ?? false} />
                </div>
              </div>
              <SaveBar pending={pending} editing={!!editing.leaders} onCancel={() => { setShowForm((s) => ({ ...s, leaders: false })); setEditing((e) => ({ ...e, leaders: null })); }} />
            </form>
          )}
          {leaders.length === 0 && !showForm.leaders ? (
            <EmptyState title="No leadership profiles yet" description="Add board and staff profiles once consent is confirmed." />
          ) : (
            <DataTable bare head={<><Th>Name</Th><Th>Role</Th><Th>Order</Th><Th>Status</Th><Th /></>}>
              {leaders.map((l) => (
                <Tr key={l.id}>
                  <Td className="font-semibold">{l.name}</Td>
                  <Td>{l.role}</Td>
                  <Td>{l.order}</Td>
                  <Td><StatusBadge status={l.isPublished ? "published" : "draft"} /></Td>
                  <Td className="text-right">
                    <button type="button" onClick={() => startEdit("leaders", l.id)} className="mr-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <DeleteButton action={deleteLeader} id={l.id} label={l.name} />
                  </Td>
                </Tr>
              ))}
            </DataTable>
          )}
        </Card>
      )}

      {/* ============ PARTNERS ============ */}
      {tab === "partners" && (
        <Card>
          <CardHeader
            title="Partners & allies"
            description="Only approved, active partners appear on the website."
            action={
              <Button size="sm" onClick={() => startEdit("partners", null)}>
                <Plus className="mr-1 h-4 w-4" /> Add partner
              </Button>
            }
          />
          {showForm.partners && (
            <form action={submit(savePartner)} className="border-b border-border/60 p-5">
              <input type="hidden" name="id" value={editing.partners ?? ""} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Partner name"><input name="name" required className={inputCls} defaultValue={partnerRows.find((p) => p.id === editing.partners)?.name ?? ""} /></Field>
                <Field label="Website URL"><input name="websiteUrl" type="url" className={inputCls} defaultValue={partnerRows.find((p) => p.id === editing.partners)?.websiteUrl ?? ""} placeholder="https://…" /></Field>
                <Field label="Description" className="sm:col-span-2"><textarea name="description" rows={2} className={inputCls} defaultValue={partnerRows.find((p) => p.id === editing.partners)?.description ?? ""} /></Field>
                <Field label="Sort order"><input name="sortOrder" type="number" min={0} className={inputCls} defaultValue={partnerRows.find((p) => p.id === editing.partners)?.sortOrder ?? 0} /></Field>
                <Field label="Approval status">
                  <select name="approvalStatus" className={inputCls} defaultValue={partnerRows.find((p) => p.id === editing.partners)?.approvalStatus ?? "pending"}>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="revoked">Revoked</option>
                  </select>
                </Field>
                <div className="sm:col-span-2">
                  <Check name="isActive" label="Active" defaultChecked={partnerRows.find((p) => p.id === editing.partners)?.isActive ?? true} />
                </div>
              </div>
              <SaveBar pending={pending} editing={!!editing.partners} onCancel={() => { setShowForm((s) => ({ ...s, partners: false })); setEditing((e) => ({ ...e, partners: null })); }} />
            </form>
          )}
          {partnerRows.length === 0 && !showForm.partners ? (
            <EmptyState title="No partners yet" description="Add partner organisations once approval is confirmed." />
          ) : (
            <DataTable bare head={<><Th>Name</Th><Th>Website</Th><Th>Approval</Th><Th>Status</Th><Th /></>}>
              {partnerRows.map((p) => (
                <Tr key={p.id}>
                  <Td className="font-semibold">{p.name}</Td>
                  <Td className="max-w-[14rem] truncate text-muted-foreground">{p.websiteUrl ?? "—"}</Td>
                  <Td><StatusBadge status={p.approvalStatus} /></Td>
                  <Td><StatusBadge status={p.isActive ? "active" : "inactive"} /></Td>
                  <Td className="text-right">
                    <button type="button" onClick={() => startEdit("partners", p.id)} className="mr-2 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <DeleteButton action={deletePartner} id={p.id} label={p.name} />
                  </Td>
                </Tr>
              ))}
            </DataTable>
          )}
        </Card>
      )}
    </div>
  );
}
