import Link from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shared building blocks for the admin portal — modern SaaS dashboard styling. */

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:text-primary"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {children}
    </Link>
  );
}

export function DetailHeader({
  back,
  title,
  badges,
  description,
}: {
  back: { href: string; label: string };
  title: React.ReactNode;
  badges?: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <div>
      <BackLink href={back.href}>{back.label}</BackLink>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
          {title}
        </h1>
        {badges}
      </div>
      {description && <div className="mt-1.5 text-sm text-muted-foreground">{description}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
          {title}
        </h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/70 bg-card shadow-[0_1px_2px_rgba(16,43,70,0.05)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 px-5 py-4">
      <div>
        <h2 className="font-heading text-base font-bold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const STAT_TONES = {
  primary: "bg-primary/10 text-primary",
  navy: "bg-navy/10 text-navy",
  cyan: "bg-accent/15 text-[#0077a8]",
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-[#8a641f]",
  destructive: "bg-destructive/10 text-destructive",
  muted: "bg-muted text-muted-foreground",
} as const;

export type StatTone = keyof typeof STAT_TONES;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  href,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  href?: string;
}) {
  const inner = (
    <Card
      className={cn(
        "group flex items-start justify-between gap-4 p-5 transition-all duration-200",
        href && "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
      )}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
        <p className="mt-2 font-heading text-[1.7rem] font-bold leading-none tracking-tight text-foreground">
          {value}
        </p>
        {hint && <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {Icon && (
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
            STAT_TONES[tone]
          )}
        >
          <Icon className="h-5 w-5" strokeWidth={2.2} />
        </span>
      )}
    </Card>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function StatusBadge({
  status,
  label,
  tone,
}: {
  status?: string | null;
  label?: string;
  tone?: "success" | "warning" | "info" | "destructive" | "muted" | "accent";
}) {
  const tones: Record<string, string> = {
    success: "bg-success/10 text-success",
    warning: "bg-warning/15 text-[#8a641f]",
    info: "bg-info/10 text-info",
    destructive: "bg-destructive/10 text-destructive",
    muted: "bg-muted text-muted-foreground",
    accent: "bg-accent/15 text-[#0077a8]",
  };
  const dotTones: Record<string, string> = {
    success: "bg-success",
    warning: "bg-warning",
    info: "bg-info",
    destructive: "bg-destructive",
    muted: "bg-muted-foreground/50",
    accent: "bg-accent",
  };
  const resolved =
    tone ??
    (status
      ? ({
          active: "success",
          approved: "success",
          published: "success",
          confirmed: "success",
          resolved: "success",
          completed: "success",
          pending: "warning",
          submitted: "info",
          scheduled: "info",
          under_review: "warning",
          info_requested: "accent",
          assigned: "warning",
          in_progress: "accent",
          draft: "muted",
          lapsed: "muted",
          suspended: "destructive",
          declined: "destructive",
          closed: "muted",
          withdrawn: "muted",
          archived: "muted",
          cancelled: "muted",
          verified: "success",
          revoked: "destructive",
          inactive: "muted",
        } as Record<string, keyof typeof tones>)[status] ?? "muted"
      : "muted");

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold capitalize",
        tones[resolved]
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotTones[resolved])} aria-hidden="true" />
      {label ?? status?.replace(/_/g, " ") ?? "—"}
    </span>
  );
}

export function FilterTabs({
  basePath,
  param = "status",
  tabs,
  active,
}: {
  basePath: string;
  param?: string;
  tabs: { value: string; label: string; count?: number }[];
  active?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter"
      className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-xl border border-border/70 bg-muted/60 p-1"
    >
      {tabs.map((t) => {
        const isActive = (active ?? "") === t.value || (!active && !t.value);
        const href = t.value ? `${basePath}?${param}=${t.value}` : basePath;
        return (
          <Link
            key={t.value || "all"}
            href={href}
            role="tab"
            aria-selected={isActive}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-150",
              isActive
                ? "bg-card text-foreground shadow-sm ring-1 ring-border/60"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
            {t.count !== undefined && (
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  isActive ? "bg-primary/10 text-primary" : "bg-muted-foreground/10"
                )}
              >
                {t.count}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function DataTable({
  head,
  children,
  minWidth = "40rem",
  empty,
  emptyColSpan,
  isEmpty,
  bare,
}: {
  head: React.ReactNode;
  children: React.ReactNode;
  minWidth?: string;
  empty?: React.ReactNode;
  emptyColSpan?: number;
  isEmpty?: boolean;
  bare?: boolean;
}) {
  const showEmpty = isEmpty ?? (empty !== undefined && empty !== null && empty !== false);
  const table = (
    <div className="overflow-x-auto">
      <table className="w-full text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-border/70 bg-muted/40">{head}</tr>
        </thead>
        <tbody>
          {showEmpty ? (
            <tr>
              <td colSpan={emptyColSpan ?? 8} className="px-4 py-14 text-center">
                {empty}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
  if (bare) return table;
  return <Card className="overflow-hidden">{table}</Card>;
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "px-4 py-3 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground",
        className
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return <td className={cn("px-4 py-3.5 align-middle", className)}>{children}</td>;
}

export function Tr({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <tr className={cn("border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30", className)}>
      {children}
    </tr>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Icon className="h-6 w-6" />
        </span>
      )}
      <p className="font-heading text-base font-bold">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function QuickAction({
  href,
  icon: Icon,
  label,
  description,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  description?: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3.5 rounded-xl border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(16,43,70,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-foreground">{label}</span>
        {description && <span className="block truncate text-xs text-muted-foreground">{description}</span>}
      </span>
    </Link>
  );
}
