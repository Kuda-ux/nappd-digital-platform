import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Download,
  Eye,
  FileText,
  Images,
  Mail,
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
} from "@/server/repositories/public-content";
import { siteConfig } from "@/config/site";
import { getSiteContent } from "@/server/services/site-content";
import { formatDate, cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Advancing the rights, dignity and inclusion of persons with psychosocial disabilities",
  description: siteConfig.description,
};

export const dynamic = "force-dynamic";

const AREA_IMAGES = [
  "/images/photos/advocacy.jpg",
  "/images/photos/workshop.jpg",
  "/images/photos/community-village.jpg",
  "/images/photos/hero-community.jpg",
];

const GALLERY = [
  { src: "/images/photos/support-group.jpg", alt: "Support group seated in a circle in open discussion", caption: "Community forums" },
  { src: "/images/photos/workshop.jpg", alt: "Participants collaborating in an educational workshop", caption: "Capacity building" },
  { src: "/images/photos/advocacy.jpg", alt: "Community engagement meeting in Kaduna, Nigeria", caption: "Rights advocacy" },
  { src: "/images/photos/gallery-nairobi.jpg", alt: "Young adults conversing on a hilltop in Nairobi", caption: "Participation" },
  { src: "/images/photos/gallery-wheelchair.jpg", alt: "Woman in a wheelchair tending her garden outdoors", caption: "Independent living" },
  { src: "/images/photos/gallery-social.jpg", alt: "Men socializing outdoors in Nigeria", caption: "Community life" },
];

const DEFAULT_HERO_TITLE =
  "Advancing the rights, dignity and inclusion of persons with psychosocial disabilities.";

const DEFAULT_WELCOME_PARAS = [
  `The National Association of Persons with Psychosocial Disabilities (NAPPD) was launched in October ${siteConfig.founded} in Zimbabwe — emerging through collaboration among organisations led by persons with lived experience of mental health conditions and psychosocial disabilities.`,
  "As an umbrella organisation, we work across Zimbabwe to strengthen the collective voice, leadership and participation of persons with psychosocial disabilities in policy, programming and community life — grounded in the UN Convention on the Rights of Persons with Disabilities.",
];

export default async function HomePage() {
  const [areas, programmes, posts, featuredPost, events, resources, partners, stats, content] =
    await Promise.all([
      getThematicAreas(),
      getPublishedProgrammes(),
      getPublishedPosts({ limit: 4 }),
      getFeaturedPost(),
      getUpcomingEvents(3),
      getFeaturedResources(3),
      getApprovedPartners(),
      getVerifiedImpactStats(),
      getSiteContent().catch(() => ({}) as Record<string, string>),
    ]);

  const heroTitle = content["site.heroTitle"]?.trim() || DEFAULT_HERO_TITLE;
  const heroSubtitle = content["site.heroSubtitle"]?.trim() || siteConfig.description;
  const heroImage = content["site.heroImage"]?.trim() || "/images/photos/hero-community.jpg";
  const welcomeTitle = content["site.welcomeTitle"]?.trim() || "A movement led by lived experience";
  const welcomeParas = content["site.welcomeBody"]?.trim()
    ? content["site.welcomeBody"].split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    : DEFAULT_WELCOME_PARAS;
  const vision = content["site.vision"]?.trim() ||
    "A Zimbabwe where persons with psychosocial disabilities enjoy full rights, dignity and participation in all aspects of community life.";
  const mission = content["site.mission"]?.trim() ||
    "To advance the rights, dignity, inclusion, participation and community-based recovery of persons with psychosocial disabilities in Zimbabwe through advocacy, peer support, capacity building and stakeholder engagement.";

  const newsPosts = posts.filter((p) => p.post.id !== featuredPost?.post.id).slice(0, 3);

  return (
    <>
      {/* ===== 1. CINEMATIC EDITORIAL HERO ===== */}
      <section className="border-b border-border bg-soft-blue">
        <div className="mx-auto grid max-w-[90rem] gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-secondary">
              <span className="h-px w-8 bg-accent" aria-hidden="true" />
              Zimbabwe · Since {siteConfig.founded}
            </p>
            <h1 className="mt-5 font-heading text-[2.6rem] font-bold leading-[1.04] tracking-tight text-navy sm:text-6xl lg:text-[4.2rem]">
              {heroTitle}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {heroSubtitle}
            </p>
            <p className="mt-4 font-serif text-xl italic text-secondary">
              “{siteConfig.slogan}”
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/about" size="lg">
                Learn About NAPPD <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/programmes" size="lg" variant="outline" className="border-navy/25 text-navy hover:bg-white">
                Explore Our Work
              </ButtonLink>
            </div>
          </div>
          <div className="lg:col-span-5">
            <figure>
              <div className="relative aspect-[4/3] overflow-hidden rounded-sm shadow-xl">
                {heroImage.startsWith("/") ? (
                  <Image
                    src={heroImage}
                    alt="African community members gathered together in vibrant traditional clothing"
                    fill
                    priority
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 42vw"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={heroImage}
                    alt="African community members gathered together in vibrant traditional clothing"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </div>
              <figcaption className="mt-3 text-xs text-muted-foreground">
                Community-centred approach — photography via Pexels.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ===== 2. WELCOME — EDITORIAL SPLIT ===== */}
      <section className="mx-auto grid max-w-[90rem] gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-5">
          <figure className="lg:sticky lg:top-28">
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm">
              <Image
                src="/images/photos/community-village.jpg"
                alt="Children and adults gathered outside a traditional home in a rural African village"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 40vw"
              />
            </div>
            <figcaption className="mt-3 text-xs text-muted-foreground">
              Meaningful participation — photography via Pexels.
            </figcaption>
          </figure>
        </div>
        <div className="lg:col-span-7 lg:pl-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">Welcome to NAPPD</p>
          <h2 className="mt-4 font-heading text-4xl font-bold leading-tight tracking-tight text-navy sm:text-5xl">
            {welcomeTitle}
          </h2>
          <div className="prose-nappd mt-6 text-muted-foreground">
            {welcomeParas.map((p, i) => (
              <p key={i} className={i === 0 ? "text-lg leading-relaxed" : undefined}>
                {p}
              </p>
            ))}
          </div>
          <dl className="mt-10 grid grid-cols-3 gap-6 border-y border-border py-8">
            {[
              ["2021", "Founded"],
              ["10", "Provinces"],
              ["UNCRPD", "Framework"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="order-2 mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{l}</dt>
                <dd className="font-heading text-3xl font-bold text-primary">{v}</dd>
              </div>
            ))}
          </dl>
          <ButtonLink href="/about" variant="outline" className="mt-8">
            Our story and governance <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ButtonLink>
        </div>
      </section>

      {/* ===== 3. VISION & MISSION — TYPOGRAPHIC FEATURE ===== */}
      <section className="bg-navy py-20 text-navy-foreground lg:py-28">
        <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
          <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-accent">Our vision</p>
              <p className="mt-5 font-serif text-3xl font-normal italic leading-snug sm:text-4xl">
                {vision}
              </p>
            </div>
            <div className="border-l-2 border-accent pl-8 lg:border-l lg:pl-12">
              <p className="text-sm font-bold uppercase tracking-[0.22em] text-accent">Our mission</p>
              <p className="mt-5 text-xl leading-relaxed text-navy-foreground/90">
                {mission}
              </p>
              <Link href="/mission-and-objectives" className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-accent hover:text-white">
                Objectives & values <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 4. AREAS OF WORK — IMAGE-LED ===== */}
      {areas.length > 0 && (
        <section className="mx-auto max-w-[90rem] px-4 py-20 sm:px-6 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">What we do</p>
              <h2 className="mt-3 font-heading text-4xl font-bold tracking-tight text-navy sm:text-5xl">
                Our areas of work
              </h2>
            </div>
            <ButtonLink href="/programmes" variant="outline">All programmes</ButtonLink>
          </div>
          <ul className="mt-14 divide-y divide-border border-y border-border">
            {areas.slice(0, 6).map((area, i) => (
              <li key={area.id} className="group grid gap-6 py-10 sm:grid-cols-12 sm:items-center">
                <div className="relative aspect-[16/9] overflow-hidden rounded-sm sm:col-span-5">
                  <Image
                    src={AREA_IMAGES[i % AREA_IMAGES.length]}
                    alt={`Photography representing ${area.name}`}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, 40vw"
                  />
                </div>
                <div className="sm:col-span-7 sm:pl-8">
                  <span className="font-heading text-sm font-bold text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-2 font-heading text-2xl font-bold text-navy sm:text-3xl">{area.name}</h3>
                  {area.description && (
                    <p className="mt-3 max-w-xl leading-relaxed text-muted-foreground">{area.description}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ===== 5. FEATURED PROJECTS ===== */}
      {programmes.length > 0 && (
        <section className="border-y border-border bg-muted py-20 lg:py-28">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">Programmes & projects</p>
                <h2 className="mt-3 font-heading text-4xl font-bold tracking-tight text-navy sm:text-5xl">Featured work</h2>
              </div>
              <ButtonLink href="/programmes" variant="outline">View all</ButtonLink>
            </div>
            <ul className="mt-14 grid gap-10 lg:grid-cols-3">
              {programmes.slice(0, 3).map((p, i) => (
                <li key={p.id} className="group flex flex-col">
                  <Link href={`/programmes/${p.slug}`} className="relative block aspect-[4/3] overflow-hidden rounded-sm">
                    <Image
                      src={AREA_IMAGES[(i + 1) % AREA_IMAGES.length]}
                      alt={`Photography for ${p.name}`}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      sizes="(max-width: 1024px) 100vw, 33vw"
                    />
                    <span className={cn(
                      "absolute left-4 top-4 rounded-sm px-3 py-1 text-xs font-bold uppercase tracking-wider",
                      p.status === "active" ? "bg-accent text-accent-foreground" : "bg-navy/80 text-white"
                    )}>
                      {p.status}
                    </span>
                  </Link>
                  <div className="pt-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {p.startDate ? `${formatDate(p.startDate)} — ${p.endDate ? formatDate(p.endDate) : "ongoing"}` : "Programme"}
                    </p>
                    <h3 className="mt-2 font-heading text-2xl font-bold leading-snug text-navy">
                      <Link href={`/programmes/${p.slug}`} className="hover:text-primary">{p.name}</Link>
                    </h3>
                    {p.description && (
                      <p className="mt-2 line-clamp-3 leading-relaxed text-muted-foreground">{p.description}</p>
                    )}
                    <Link href={`/programmes/${p.slug}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:text-secondary">
                      Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ===== 6. FULL-WIDTH PHOTOGRAPHIC FEATURE ===== */}
      <section className="relative overflow-hidden">
        <div className="relative aspect-[21/9] min-h-72 w-full sm:aspect-[3/1]">
          <Image
            src="/images/photos/advocacy.jpg"
            alt="Community engagement meeting — participants gathered for dialogue and advocacy"
            fill
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-navy/85 via-navy/55 to-transparent" />
          <div className="absolute inset-0 flex items-center">
            <div className="mx-auto w-full max-w-[90rem] px-4 sm:px-6">
              <p className="max-w-xl font-serif text-2xl italic leading-snug text-white sm:text-3xl">
                “Nothing Without Us.”
              </p>
              <p className="mt-3 text-sm font-semibold uppercase tracking-[0.18em] text-accent">
                The NAPPD advocacy principle
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 7. VERIFIED IMPACT ===== */}
      {stats.length > 0 && (
        <section className="border-b border-border bg-muted py-16 lg:py-20">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">Our impact</p>
              <h2 className="mt-3 font-heading text-3xl font-bold tracking-tight text-navy sm:text-4xl">Measured, verified change</h2>
            </div>
            <dl className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.id} className="border-l-2 border-accent pl-5">
                  <dd className="font-heading text-4xl font-bold text-primary">
                    {s.prefix}{s.value.toLocaleString()}{s.suffix}
                  </dd>
                  <dt className="mt-2 text-sm font-semibold text-foreground">{s.label}</dt>
                  {s.description && <dd className="mt-1 text-xs text-muted-foreground">{s.description}</dd>}
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      {/* ===== 8. NEWS & STORIES — MAGAZINE ===== */}
      {(featuredPost || newsPosts.length > 0) && (
        <section className="mx-auto max-w-[90rem] px-4 py-20 sm:px-6 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">News & stories</p>
              <h2 className="mt-3 font-heading text-4xl font-bold tracking-tight text-navy sm:text-5xl">Latest from NAPPD</h2>
            </div>
            <ButtonLink href="/news" variant="outline">All stories</ButtonLink>
          </div>
          <div className="mt-14 grid gap-12 lg:grid-cols-12">
            {featuredPost && (
              <article className="lg:col-span-7">
                <Link href={`/news/${featuredPost.post.slug}`} className="group block">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-sm bg-muted">
                    <Image src="/images/photos/programme-workshop.jpg" alt="" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 58vw" />
                  </div>
                  <p className="mt-5 text-sm font-semibold text-secondary">
                    {featuredPost.category?.name ?? "News"} · {formatDate(featuredPost.post.publishedAt)}
                  </p>
                  <h3 className="mt-2 font-heading text-3xl font-bold leading-tight text-navy group-hover:text-primary sm:text-4xl">
                    {featuredPost.post.title}
                  </h3>
                  {featuredPost.post.excerpt && <p className="mt-3 text-lg text-muted-foreground">{featuredPost.post.excerpt}</p>}
                </Link>
              </article>
            )}
            {newsPosts.length > 0 && (
              <ul className={cn("divide-y divide-border", featuredPost ? "lg:col-span-5" : "lg:col-span-12")}>
                {newsPosts.map(({ post, category }) => (
                  <li key={post.id}>
                    <Link href={`/news/${post.slug}`} className="group block py-6 first:pt-0">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {category?.name ?? "News"} · {formatDate(post.publishedAt)}
                      </p>
                      <h3 className="mt-2 font-heading text-xl font-bold leading-snug text-navy group-hover:text-primary">{post.title}</h3>
                      {post.excerpt && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {/* ===== 9. UPCOMING EVENTS ===== */}
      {events.length > 0 && (
        <section className="border-y border-border bg-muted py-20 lg:py-24">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">Get involved</p>
                <h2 className="mt-3 font-heading text-4xl font-bold tracking-tight text-navy sm:text-5xl">Upcoming events</h2>
              </div>
              <ButtonLink href="/events" variant="outline">All events</ButtonLink>
            </div>
            <ul className="mt-12 divide-y divide-border rounded-sm border border-border bg-card">
              {events.map((e) => (
                <li key={e.id}>
                  <Link href={`/events/${e.slug}`} className="group flex flex-col gap-3 p-6 transition-colors hover:bg-soft-blue sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="flex items-center gap-2 text-sm font-semibold text-secondary">
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                        {formatDate(e.startAt, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                        {e.isOnline ? " · Online" : e.venue ? ` · ${e.venue}` : ""}
                      </p>
                      <h3 className="mt-1.5 font-heading text-xl font-bold text-navy group-hover:text-primary">{e.title}</h3>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-primary">
                      {e.eligibility === "member_only" ? "Members" : "Register"}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ===== 10. GALLERY PREVIEW ===== */}
      <section className="mx-auto max-w-[90rem] px-4 py-20 sm:px-6 lg:py-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">In pictures</p>
            <h2 className="mt-3 font-heading text-4xl font-bold tracking-tight text-navy sm:text-5xl">Gallery</h2>
            <p className="mt-4 text-muted-foreground">
              Moments from NAPPD&apos;s work — community forums, workshops, campaigns
              and gatherings. Photography via Pexels.
            </p>
          </div>
          <ButtonLink href="/contact" variant="outline">
            <Images className="h-4 w-4" aria-hidden="true" /> View gallery
          </ButtonLink>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {GALLERY.map((g, i) => (
            <li key={i} className={cn("relative overflow-hidden rounded-sm", i % 3 === 0 && "row-span-2 aspect-[3/4]", i % 3 !== 0 && "aspect-square")}>
              <Image src={g.src} alt={g.alt} fill className="object-cover transition-transform duration-500 hover:scale-105" sizes="(max-width: 640px) 50vw, 16vw" />
            </li>
          ))}
        </ul>
      </section>

      {/* ===== 11. RESOURCE SPOTLIGHT ===== */}
      {resources.length > 0 && (
        <section className="border-y border-border bg-muted py-20 lg:py-24">
          <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-secondary">Knowledge hub</p>
                <h2 className="mt-3 font-heading text-4xl font-bold tracking-tight text-navy sm:text-5xl">Resource spotlight</h2>
              </div>
              <ButtonLink href="/resources" variant="outline">Browse resources</ButtonLink>
            </div>
            <ul className="mt-12 grid gap-6 md:grid-cols-3">
              {resources.map(({ resource, category }) => (
                <li key={resource.id} className="flex flex-col rounded-sm border border-border bg-card p-6">
                  <Download className="h-6 w-6 text-secondary" aria-hidden="true" />
                  <h3 className="mt-3 font-heading text-lg font-bold leading-snug text-navy">
                    <Link href={`/resources/${resource.slug}`} className="hover:text-primary">{resource.title}</Link>
                  </h3>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {category?.name ?? "Resource"} · {resource.format.toUpperCase()}
                  </p>
                  {resource.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{resource.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ===== 12. GET INVOLVED — NAVY CTA ===== */}
      <section className="bg-navy py-20 text-navy-foreground lg:py-24">
        <div className="mx-auto grid max-w-[90rem] gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-heading text-4xl font-bold tracking-tight sm:text-5xl">Stand with us</h2>
            <p className="mt-5 max-w-md text-lg text-navy-foreground/80">
              Whether you are a person with psychosocial disability, a family
              member, an organisation or a supporter — there is a place for you
              in this movement.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <ButtonLink href="/membership/apply" variant="accent" size="lg">
                Become a Member <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/contact" variant="outline" size="lg" className="border-white/30 text-white hover:bg-white/10">
                Partner with us
              </ButtonLink>
            </div>
          </div>
          <NewsletterForm />
        </div>
      </section>

      {/* ===== 13. PARTNERS ===== */}
      {partners.length > 0 && (
        <section className="mx-auto max-w-[90rem] px-4 py-16 sm:px-6">
          <h2 className="text-center font-heading text-2xl font-bold text-navy">Partners & allies</h2>
          <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-12 gap-y-8">
            {partners.map((p) => (
              <li key={p.id} className="font-heading text-lg font-bold text-muted-foreground">{p.name}</li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function NewsletterForm() {
  return (
    <div className="rounded-sm border border-white/20 bg-white/5 p-7">
      <h3 className="font-heading text-xl font-bold text-white">Stay informed</h3>
      <p className="mt-2 text-sm text-navy-foreground/75">
        Subscribe to NAPPD news and updates. We respect your privacy — unsubscribe at any time.
      </p>
      <form action="/api/newsletter" method="post" className="mt-5 space-y-3">
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          placeholder="Your email address"
          className="w-full rounded-sm border border-white/25 bg-white px-4 py-3 text-foreground placeholder:text-muted-foreground"
        />
        <button
          type="submit"
          className="w-full rounded-sm bg-accent px-4 py-3 font-heading text-sm font-bold text-accent-foreground transition-colors hover:bg-accent/90"
        >
          Subscribe
        </button>
      </form>
      <p className="mt-3 text-xs text-navy-foreground/60">
        By subscribing you consent to receiving NAPPD communications.
      </p>
    </div>
  );
}
