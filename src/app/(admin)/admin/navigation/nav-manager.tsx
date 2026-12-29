"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { saveNavItem, deleteNavItem } from "./actions";
import { Field, Input, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  location: string;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
};

const LOCATIONS = [
  { value: "primary", label: "Header menu (primary)" },
  { value: "footer", label: "Footer menu" },
  { value: "secondary", label: "Secondary" },
];

export function NavManager({ items }: { items: NavItem[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<NavItem | "new" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function run(fn: (fd: FormData) => Promise<{ ok: boolean; error?: string }>, fd: FormData, msg: string) {
    setError("");
    setNotice("");
    startTransition(async () => {
      const res = await fn(fd);
      if (res.ok) {
        setNotice(msg);
        setEditing(null);
        router.refresh();
      } else {
        setError(res.error ?? "Action failed.");
      }
    });
  }

  const editingItem = editing && editing !== "new" ? editing : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {items.filter((i) => i.isActive && i.location === "primary").length} items in the header menu ·{" "}
          {items.filter((i) => i.isActive && i.location === "footer").length} in the footer
        </p>
        <Button size="sm" onClick={() => setEditing("new")} disabled={pending}>
          <Plus className="h-4 w-4" /> Add menu item
        </Button>
      </div>

      {editing && (
        <form
          className="rounded-xl border border-primary/30 bg-soft-blue p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            if (editingItem) fd.set("id", editingItem.id);
            run(saveNavItem, fd, editingItem ? "Menu item updated." : "Menu item added.");
          }}
        >
          <h3 className="mb-3 font-heading text-sm font-bold">
            {editingItem ? `Edit — ${editingItem.label}` : "New menu item"}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Label" htmlFor="nav-label" required>
              <Input id="nav-label" name="label" required defaultValue={editingItem?.label ?? ""} placeholder="e.g. Our Programmes" />
            </Field>
            <Field label="Link" htmlFor="nav-href" required hint="Internal path like /programmes or a full https:// URL">
              <Input id="nav-href" name="href" required defaultValue={editingItem?.href ?? ""} placeholder="/programmes" />
            </Field>
            <Field label="Location" htmlFor="nav-location">
              <Select id="nav-location" name="location" defaultValue={editingItem?.location ?? "primary"}>
                {LOCATIONS.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Sort order" htmlFor="nav-order" hint="Lower numbers appear first">
              <Input id="nav-order" name="sortOrder" type="number" min={0} defaultValue={editingItem?.sortOrder ?? items.length} />
            </Field>
            <Field label="Status" htmlFor="nav-active">
              <Select id="nav-active" name="isActive" defaultValue={editingItem?.isActive === false ? "false" : "true"}>
                <option value="true">Active (visible on site)</option>
                <option value="false">Hidden</option>
              </Select>
            </Field>
          </div>
          <div className="mt-4 flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save item"}</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {notice && <p className="rounded-lg bg-success/10 p-3 text-sm font-medium text-success" role="status">{notice}</p>}

      {/* Grouped editable list */}
      {LOCATIONS.map((loc) => {
        const locItems = items.filter((i) => i.location === loc.value);
        if (locItems.length === 0) return null;
        return (
          <div key={loc.value} className="rounded-xl border border-border">
            <p className="border-b border-border bg-muted/50 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {loc.label}
            </p>
            <ul className="divide-y divide-border/60">
              {locItems.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {i.label}
                      {!i.isActive && <span className="ml-2 text-[11px] font-normal text-muted-foreground">(hidden)</span>}
                    </p>
                    <p className="truncate font-mono text-xs text-muted-foreground">{i.href} · order {i.sortOrder}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(i)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-primary"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        setError("");
                        startTransition(async () => {
                          const res = await deleteNavItem(i.id);
                          if (res.ok) {
                            setNotice("Menu item deleted.");
                            router.refresh();
                          } else {
                            setError(res.error ?? "Delete failed.");
                          }
                        });
                      }}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
