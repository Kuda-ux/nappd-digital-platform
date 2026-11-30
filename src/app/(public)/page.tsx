import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Download,
  FileText,
  HandHeart,
  Mail,
  Megaphone,
  Users,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import {
  getThematicAreas,
  getPublishedProgrammes,
  getPublishedPosts,
  getFeaturedPost,
  getUpcomingEvents,
  getFeaturedResources,
  getApprovedPartners,
  getVerifiedImpactStats,
  getProvinces,
} from "@/server/repositories/public-content";
import { siteConfig } from "@/config/site";
import { formatDate, cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Rights. Dignity. Inclusion.",
  description: siteConfig.description,
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [areas, programmes, posts, featuredPost, events, resources, partners, stats] =
    await Promise.all([
      getThematicAreas(),
      getPublishedProgrammes(),
      getPublishedPosts({ limit: 4 }),
      getFeaturedPost(),
      getUpcomingEvents(3),
      getFeaturedResources(3),
      getApprovedPartners(),
      getVerifiedImpactStats(),
    ]);

  const newsPosts = posts.filter((p) => p.post.id !== featuredPost?.post.id).slice(0, 3);

  return (
    <>
      {/* ============ SECTION 1: HERO ============ */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-[90rem] gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-24">
          <div className="max-w-xl">
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-accent">
              Zimbabwe · Est. 2021
            </p>
            <h1 className="mt-4 font-heading text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Rights. Dignity. Inclusion.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-primary-foreground/85">
              Building a Zimbabwe where persons with psychosocial disabilities are
              heard, respected and fully included in society.
            </p>
            <p className="mt-4 font-serif text-xl italic text-accent">
              “{siteConfig.slogan}”
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/programmes" size="lg" variant="accent">
                Explore Our Work <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/membership/apply" size="lg" variant="outline" className="border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10">
                Become a Member
              </ButtonLink>
            </div>
          </div>
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg shadow-2xl">
              <Image
                src="/images/hero-community.svg"
                alt="Abstract illustration of community members connected in a network"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
            </div>
            <p className="mt-3 text-xs text-primary-foreground/60">
              Illustration placeholder — approved photography will replace this asset.
            </p>
          </div>
        </div>
      </section>

      {/* ============ SECTION 2: QUICK ENGAGEMENT ============ */}
      <section aria-label="Get involved" className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-[90rem] grid-cols-2 gap-px lg:grid-cols-4">
          {[
            { icon: Users, title: "Become a Member", desc: "Join the NAPPD community", href: "/membership/apply" },
            { icon: FileText, title: "Explore Resources", desc: "Guides, toolkits and reports", href: "/resources" },
            { icon: CalendarDays, title: "Attend an Event", desc: "Workshops, meetings and webinars", href: "/events" },
            { icon: HandHeart, title: "Support Our Work", desc: "Partner with NAPPD", href: "/donate" },
          ].map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group flex items-start gap-4 p-6 transition-colors hover:bg-muted/60 sm:p-8"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-muted text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-heading text-base font-bold text-foreground">
                  {item.title}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{item.desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ============ SECTION 3: WHO WE ARE ============ */}
      <section className="mx-auto max-w-[90rem] px-4 py-20 sm:px-6 lg:py-28">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">
              Who we are
            </p>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              An umbrella organisation led by lived experience
            </h2>
            <div className="prose-nappd mt-6 text-muted-foreground">
              <p>
                The National Association of Persons with Psychosocial Disabilities
                (NAPPD) was launched in October {siteConfig.founded} in Zimbabwe.
                We emerged through collaboration among organisations led by persons
                with lived experience of mental health conditions and psychosocial
                disabilities.
              </p>
              <p>
                NAPPD advocates for the rights, dignity, inclusion, participation
                and community-based recovery of persons with psychosocial
                disabilities — work that aligns with the United Nations Convention
                on the Rights of Persons with Disabilities (UNCRPD).
              </p>
            </div>
            <ButtonLink href="/about" variant="outline" className="mt-6">
              More about NAPPD <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
          </div>
          <div className="lg:col-span-7">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-card p-7">
                <h3 className="font-heading text-lg font-bold text-primary">Our approach</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Community-based, peer-led and rights-focused. Persons with
                  psychosocial disabilities lead our work — nothing about us
                  without us.
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-7">
                <h3 className="font-heading text-lg font-bold text-primary">Our alignment</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Our advocacy is grounded in the UNCRPD and Zimbabwe&apos;s
                  disability inclusion framework.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SECTION 4: AREAS OF WORK ============ */}
      {areas.length > 0 && (
        <section className="border-y border-border bg-muted/40 py-20 lg:py-28">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">
                What we do
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Our areas of work
              </h2>
              <p className="mt-4 text-muted-foreground">
                Thematic focus areas guiding NAPPD&apos;s programmes, advocacy and
                community engagement.
              </p>
            </div>
            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {areas.slice(0, 8).map((area, i) => (
                <li
                  key={area.id}
                  className="group rounded-lg border border-border bg-card p-6 transition-shadow hover:shadow-md"
                >
                  <span className="font-heading text-3xl font-bold text-accent/70">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 font-heading text-lg font-bold text-foreground">
                    {area.name}
                  </h3>
                  {area.description && (
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {area.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ============ SECTION 5: FEATURED PROGRAMMES ============ */}
      {programmes.length > 0 && (
        <section className="mx-auto max-w-[90rem] px-4 py-20 sm:px-6 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">
                Programmes & projects
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Featured work
              </h2>
            </div>
            <ButtonLink href="/programmes" variant="outline">
              View all programmes
            </ButtonLink>
          </div>
          <ul className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {programmes.slice(0, 3).map((p) => (
              <li key={p.id} className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-lg">
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  <Image
                    src="/images/programme-default.svg"
                    alt=""
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                    <span className={cn(
                      "rounded-full px-2.5 py-1",
                      p.status === "active" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
                    )}>
                      {p.status}
                    </span>
                    {p.startDate && (
                      <span className="text-muted-foreground">
                        {formatDate(p.startDate)} — {p.endDate ? formatDate(p.endDate) : "ongoing"}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-heading text-xl font-bold text-foreground">
                    <Link href={`/programmes/${p.slug}`} className="hover:text-secondary">
                      {p.name}
                    </Link>
                  </h3>
                  {p.description && (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {p.description}
                    </p>
                  )}
                  <Link
                    href={`/programmes/${p.slug}`}
                    className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-primary hover:text-secondary"
                  >
                    Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ============ SECTION 6: IMPACT (verified stats only) ============ */}
      {stats.length > 0 && (
        <section className="bg-primary py-20 text-primary-foreground lg:py-24">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-accent">
                Our impact
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
                Measured, verified change
              </h2>
            </div>
            <dl className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.id} className="border-l-2 border-accent pl-5">
                  <dt className="order-2 mt-2 text-sm text-primary-foreground/75">{s.label}</dt>
                  <dd className="font-heading text-4xl font-bold text-accent">
                    {s.prefix}{s.value.toLocaleString()}{s.suffix}
                  </dd>
                  {s.description && (
                    <dd className="mt-1 text-xs text-primary-foreground/60">{s.description}</dd>
                  )}
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* ============ SECTION 7: UPCOMING EVENTS ============ */}
      {events.length > 0 && (
        <section className="mx-auto max-w-[90rem] px-4 py-20 sm:px-6 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">
                Get involved
              </p>
              <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Upcoming events
              </h2>
            </div>
            <ButtonLink href="/events" variant="outline">All events</ButtonLink>
          </div>
          <ul className="mt-12 divide-y divide-border rounded-lg border border-border bg-card">
            {events.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/events/${e.slug}`}
                  className="group flex flex-col gap-4 p-6 transition-colors hover:bg-muted/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="flex items-center gap-2 text-sm font-semibold text-secondary">
                      <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      {formatDate(e.startAt, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                      {e.isOnline ? " · Online" : e.venue ? ` · ${e.venue}` : ""}
                    </p>
                    <h3 className="mt-1.5 font-heading text-lg font-bold text-foreground group-hover:text-primary">
                      {e.title}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                    {e.eligibility === "member_only" ? "Members" : "Register"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ============ SECTION 8: NEWS ============ */}
      {(featuredPost || newsPosts.length > 0) && (
        <section className="border-y border-border bg-muted/40 py-20 lg:py-28">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">
                  News & activities
                </p>
                <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Latest from NAPPD
                </h2>
              </div>
              <ButtonLink href="/news" variant="outline">All news</ButtonLink>
            </div>
            <div className="mt-12 grid gap-10 lg:grid-cols-12">
              {featuredPost && (
                <article className="lg:col-span-7">
                  <Link href={`/news/${featuredPost.post.slug}`} className="group block">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-lg bg-muted">
                      <Image
                        src="/images/programme-default.svg"
                        alt=""
                        fill
                        className="object-cover"
                        sizes="(max-width: 1024px) 100vw, 58vw"
                      />
                    </div>
                    <p className="mt-5 text-sm font-semibold text-secondary">
                      {featuredPost.category?.name ?? "News"} · {formatDate(featuredPost.post.publishedAt)}
                      {featuredPost.post.authorName ? ` · ${featuredPost.post.authorName}` : ""}
                    </p>
                    <h3 className="mt-2 font-heading text-2xl font-bold leading-snug text-foreground group-hover:text-primary sm:text-3xl">
                      {featuredPost.post.title}
                    </h3>
                    {featuredPost.post.excerpt && (
                      <p className="mt-3 text-muted-foreground">{featuredPost.post.excerpt}</p>
                    )}
                  </Link>
                </article>
              )}
              {newsPosts.length > 0 && (
                <ul className={cn("divide-y divide-border", featuredPost ? "lg:col-span-5" : "lg:col-span-12")}>
                  {newsPosts.map(({ post, category }) => (
                    <li key={post.id}>
                      <Link href={`/news/${post.slug}`} className="group block py-5 first:pt-0">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {category?.name ?? "News"} · {formatDate(post.publishedAt)}
                        </p>
                        <h3 className="mt-1.5 font-heading text-lg font-bold leading-snug text-foreground group-hover:text-primary">
                          {post.title}
                        </h3>
                        {post.excerpt && (
                          <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ============ SECTION 9: VOICES (lived experience) ============ */}
      <section className="mx-auto max-w-[90rem] px-4 py-20 sm:px-6 lg:py-28">
        <div className="mx-auto max-w-3xl text-center">
          <Megaphone className="mx-auto h-8 w-8 text-accent" aria-hidden="true" />
          <h2 className="mt-4 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Voices of lived experience
          </h2>
          <p className="mt-4 text-muted-foreground">
            Stories, interviews and perspectives from persons with psychosocial
            disabilities — shared only with appropriate consent.
          </p>
          <p className="mt-6 font-serif text-xl italic text-foreground">
            “Nothing About Us Without Us.”
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            — NAPPD advocacy principle
          </p>
          <ButtonLink href="/contact" variant="outline" className="mt-8">
            Share your story <Mail className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </section>

      {/* ============ SECTION 10: RESOURCE SPOTLIGHT ============ */}
      {resources.length > 0 && (
        <section className="border-t border-border bg-card py-20 lg:py-24">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-xl">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">
                  Knowledge hub
                </p>
                <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  Resource spotlight
                </h2>
              </div>
              <ButtonLink href="/resources" variant="outline">Browse resources</ButtonLink>
            </div>
            <ul className="mt-12 grid gap-6 md:grid-cols-3">
              {resources.map(({ resource, category }) => (
                <li key={resource.id} className="rounded-lg border border-border bg-background p-6">
                  <Download className="h-6 w-6 text-secondary" aria-hidden="true" />
                  <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-foreground">
                    <Link href={`/resources/${resource.slug}`} className="hover:text-primary">
                      {resource.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {category?.name ?? "Resource"} · {resource.format.toUpperCase()}
                  </p>
                  {resource.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{resource.description}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ============ SECTION 11: PARTNERS (approved only) ============ */}
      {partners.length > 0 && (
        <section className="mx-auto max-w-[90rem] px-4 py-16 sm:px-6">
          <h2 className="text-center font-heading text-2xl font-bold text-foreground">
            Partners & allies
          </h2>
          <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
            {partners.map((p) => (
              <li key={p.id} className="text-lg font-heading font-bold text-muted-foreground">
                {p.name}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ============ SECTION 12+13: PARTICIPATION & NEWSLETTER ============ */}
      <section className="bg-primary py-20 text-primary-foreground lg:py-24">
        <div className="mx-auto grid max-w-[90rem] gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Stand with us
            </h2>
            <p className="mt-4 max-w-md text-primary-foreground/80">
              Whether you are a person with psychosocial disability, a family
              member, an organisation or a supporter — there is a place for you
              in this movement.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/membership/apply" variant="accent" size="lg">
                Become a Member
              </ButtonLink>
              <ButtonLink href="/contact" variant="outline" size="lg" className="border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground/10">
                Partner with us
              </ButtonLink>
            </div>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}

function NewsletterForm() {
  return (
    <div className="rounded-lg border border-primary-foreground/20 bg-primary-foreground/5 p-7">
      <h3 className="font-heading text-xl font-bold">Stay informed</h3>
      <p className="mt-2 text-sm text-primary-foreground/75">
        Subscribe to NAPPD news and updates. We respect your privacy — unsubscribe
        at any time.
      </p>
      <form action="/api/newsletter" method="post" className="mt-5 space-y-3">
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          placeholder="Your email address"
          className="w-full rounded-md border border-primary-foreground/25 bg-white px-4 py-3 text-foreground placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          className="w-full rounded-md bg-accent px-4 py-3 font-heading text-sm font-bold text-accent-foreground transition-colors hover:bg-accent/90"
        >
          Subscribe
        </button>
      </form>
      <p className="mt-3 text-xs text-primary-foreground/60">
        By subscribing you consent to receiving NAPPD communications.
      </p>
    </div>
  );
}
