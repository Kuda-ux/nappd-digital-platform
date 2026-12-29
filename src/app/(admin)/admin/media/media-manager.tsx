"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, Copy, Check, Pencil, X } from "lucide-react";
import { uploadMedia, updateMedia, deleteMedia } from "./actions";
import { Field, Input, Select } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/admin/delete-button";
import { StatusBadge } from "@/components/admin/ui";

export type MediaItem = {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  altText: string | null;
  caption: string | null;
  source: string | null;
  licence: string | null;
  consentStatus: string | null;
  accessLevel: "public" | "members" | "staff" | "restricted";
  createdAt: string;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImage(mime: string) {
  return mime.startsWith("image/");
}

export function MediaManager({ items }: { items: MediaItem[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) {
    setError("");
    setNotice("");
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        setNotice(msg);
        setEditing(null);
        if (fileRef.current) fileRef.current.value = "";
        router.refresh();
      } else {
        setError(res.error ?? "Action failed.");
      }
    });
  }

  function copyUrl(id: string) {
    const url = `${window.location.origin}/api/media/${id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    });
  }

  return (
    <div className="space-y-6">
      {/* Upload form */}
      <form
        className="rounded-xl border border-border bg-muted/40 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          run(() => uploadMedia(fd), "File uploaded to the media library.");
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <Field label="File" htmlFor="media-file" required>
              <Input
                ref={fileRef}
                id="media-file"
                name="file"
                type="file"
                required
                accept="image/*,application/pdf,video/mp4"
              />
            </Field>
          </div>
          <Field label="Alt text" htmlFor="media-alt">
            <Input id="media-alt" name="altText" placeholder="Describe the image for accessibility" />
          </Field>
          <Field label="Caption" htmlFor="media-caption">
            <Input id="media-caption" name="caption" />
          </Field>
          <Field label="Source" htmlFor="media-source">
            <Input id="media-source" name="source" placeholder="e.g. NAPPD archive" />
          </Field>
          <Field label="Licence" htmlFor="media-licence">
            <Input id="media-licence" name="licence" placeholder="e.g. CC BY 4.0" />
          </Field>
          <Field label="Consent status" htmlFor="media-consent">
            <Select id="media-consent" name="consentStatus" defaultValue="">
              <option value="">—</option>
              <option value="not_required">Not required</option>
              <option value="obtained">Obtained</option>
              <option value="pending">Pending</option>
            </Select>
          </Field>
          <Field label="Access level" htmlFor="media-access">
            <Select id="media-access" name="accessLevel" defaultValue="public">
              <option value="public">Public</option>
              <option value="members">Members</option>
              <option value="staff">Staff</option>
              <option value="restricted">Restricted</option>
            </Select>
          </Field>
        </div>
        <div className="mt-4">
          <Button type="submit" size="sm" disabled={pending}>
            <Upload className="h-4 w-4" /> {pending ? "Uploading…" : "Upload file"}
          </Button>
          <p className="mt-2 text-xs text-muted-foreground">
            Images, PDFs and MP4 videos up to 8 MB. Files are stored securely and served at a permanent URL.
          </p>
        </div>
      </form>

      {error && <p className="rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive" role="alert">{error}</p>}
      {notice && <p className="rounded-lg bg-success/10 p-3 text-sm font-medium text-success" role="status">{notice}</p>}

      {/* Edit panel */}
      {editing && (
        <form
          className="rounded-xl border border-primary/30 bg-soft-blue p-4"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            run(() => updateMedia(editing.id, fd), "Media details updated.");
          }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-sm font-bold">Edit — {editing.fileName}</h3>
            <button type="button" onClick={() => setEditing(null)} className="text-muted-foreground hover:text-foreground" aria-label="Close">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Alt text" htmlFor="edit-alt">
              <Input id="edit-alt" name="altText" defaultValue={editing.altText ?? ""} />
            </Field>
            <Field label="Caption" htmlFor="edit-caption">
              <Input id="edit-caption" name="caption" defaultValue={editing.caption ?? ""} />
            </Field>
            <Field label="Source" htmlFor="edit-source">
              <Input id="edit-source" name="source" defaultValue={editing.source ?? ""} />
            </Field>
            <Field label="Licence" htmlFor="edit-licence">
              <Input id="edit-licence" name="licence" defaultValue={editing.licence ?? ""} />
            </Field>
            <Field label="Consent status" htmlFor="edit-consent">
              <Select id="edit-consent" name="consentStatus" defaultValue={editing.consentStatus ?? ""}>
                <option value="">—</option>
                <option value="not_required">Not required</option>
                <option value="obtained">Obtained</option>
                <option value="pending">Pending</option>
              </Select>
            </Field>
            <Field label="Access level" htmlFor="edit-access">
              <Select id="edit-access" name="accessLevel" defaultValue={editing.accessLevel}>
                <option value="public">Public</option>
                <option value="members">Members</option>
                <option value="staff">Staff</option>
                <option value="restricted">Restricted</option>
              </Select>
            </Field>
          </div>
          <div className="mt-4 flex gap-2">
            <Button type="submit" size="sm" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      )}

      {/* Grid */}
      {items.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <div key={item.id} className="group overflow-hidden rounded-xl border border-border bg-card">
              <div className="relative flex h-36 items-center justify-center bg-muted">
                {isImage(item.mimeType) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/media/${item.id}`}
                    alt={item.altText ?? item.fileName}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="px-3 text-center text-xs font-semibold text-muted-foreground">
                    {item.mimeType === "application/pdf" ? "PDF document" : item.mimeType === "video/mp4" ? "Video" : item.fileName}
                  </div>
                )}
              </div>
              <div className="p-3">
                <p className="truncate text-[13px] font-semibold" title={item.fileName}>{item.fileName}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {formatSize(item.fileSize)} · {item.mimeType.split("/")[1]?.toUpperCase() ?? item.mimeType}
                </p>
                <div className="mt-2 flex items-center justify-between gap-1">
                  <StatusBadge status={item.accessLevel} />
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => copyUrl(item.id)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-primary"
                      title="Copy file URL"
                    >
                      {copied === item.id ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(item)}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-primary"
                      title="Edit details"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <DeleteButton action={deleteMedia} id={item.id} label="file" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
