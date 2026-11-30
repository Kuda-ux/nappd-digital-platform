export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="border-b border-border bg-muted/40">
      <div className="mx-auto max-w-[90rem] px-4 py-14 sm:px-6 lg:py-20">
        {eyebrow && (
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">{eyebrow}</p>
        )}
        <h1 className="mt-3 max-w-3xl font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}

export function PageSection({
  title,
  children,
  className,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`mx-auto max-w-[90rem] px-4 py-14 sm:px-6 ${className ?? ""}`}>
      {title && (
        <h2 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {title}
        </h2>
      )}
      <div className={title ? "mt-8" : ""}>{children}</div>
    </section>
  );
}
