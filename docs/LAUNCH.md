# NAPPD Digital Platform — Launch & Handover Guide

**Domain:** https://www.nappd.org (apex `nappd.org` redirects to `www`)
**Hosting:** Vercel (application) · Neon (database) · Webzim (email only)
**Last updated:** 28 December 2026

---

## 1. Domain status

| Item | Status |
|---|---|
| `nappd.org` DNS | Resolves to Vercel (216.198.79.1) |
| `www.nappd.org` | Live, serving the platform |
| Apex → www redirect | Active (308 Permanent Redirect) |
| HTTPS | Active (Vercel-managed certificate, auto-renews) |
| Email (MX/SPF) | `mail.nappd.org` MX + Webzim SPF records intact — email hosting unaffected by the website move |

**No DNS changes are required.** The website and email coexist: web traffic goes to Vercel, mail goes to Webzim.

---

## 2. Vercel environment variables — ✅ DONE (28 Dec 2026)

Set via Vercel API and verified live:

| Variable | Value | Status |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://www.nappd.org` | ✅ production + preview — canonical URLs, sitemap, OG, auth redirects all resolve to nappd.org |
| `BETTER_AUTH_URL` | `https://www.nappd.org` | ✅ production — auth callbacks and email links use the real domain |

**Still to add when ready:**

| Variable | Value | When |
|---|---|---|
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `G-XXXXXXXXXX` | After creating the GA4 property (§4) |
| `GOOGLE_SITE_VERIFICATION` | *(token from Search Console — §3)* | When verifying Search Console |

> After adding either, redeploy (Vercel → Deployments → ⋯ → Redeploy).

Already configured (do not change): `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `EMAIL_FROM`, `BLOB_READ_WRITE_TOKEN`, `PAYMENT_*`, `CRON_SECRET`.

> **Important:** after changing env vars, redeploy (Vercel → Deployments → ⋯ → Redeploy) for them to take effect.

---

## 3. Google Search Console (get indexed fast)

1. Go to https://search.google.com/search-console → **Add property**.
2. Choose **URL prefix**: `https://www.nappd.org` (simpler than DNS verification since DNS is managed at Webzim).
3. Pick the **HTML tag** verification method. Copy only the token value (the long string inside `content="..."`).
4. Set it as `GOOGLE_SITE_VERIFICATION` in Vercel env vars and redeploy.
5. Back in Search Console, click **Verify**.
6. Once verified, submit the sitemap: **Sitemaps →** enter `sitemap.xml` → Submit.
   - The sitemap is generated automatically at `/sitemap.xml` and includes every published programme, project, event, news article and public resource.
7. Use **URL Inspection → Request Indexing** on the homepage to speed up first indexing.

---

## 4. Google Analytics 4

1. Go to https://analytics.google.com → **Admin → Create Property** → name it "NAPPD Website".
2. Create a **Web** data stream for `https://www.nappd.org`.
3. Copy the **Measurement ID** (`G-XXXXXXXXXX`).
4. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` in Vercel env vars and redeploy.
5. Verify: visit the site, then in GA4 **Reports → Realtime** you should see your visit within ~30 seconds.

---

## 5. SEO already implemented

- Unique title + meta description on **all 21 public pages** (template: `%s | NAPPD Zimbabwe`)
- Canonical URLs, `en-ZW` locale, Open Graph + Twitter `summary_large_image` cards
- Branded OG image (`opengraph-image.png`, 1200×630) auto-generated from the NAPPD logo
- `robots.txt` (`/robots.txt`) — allows all public pages, blocks `/admin`, `/member`, `/api`, `/login`
- `sitemap.xml` — static routes + all published dynamic content from the database
- `manifest.webmanifest` — installable PWA metadata, NAPPD name/theme colour
- **Schema.org JSON-LD** — `NGO` organisation + `WebSite` structured data on every public page
- NAPPD-branded favicons: `favicon.ico` (16/32/48), `icon.png`, `apple-icon.png`, PWA icons 192/512
- Security headers on all routes: `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`

---

## 6. Portal security checklist

| Control | Status |
|---|---|
| Password + email verification required | ✅ Built-in (Better Auth) |
| MFA (TOTP two-factor) available for staff | ✅ Plugin enabled — **staff should enable it** in member settings |
| Session expiry | ✅ 7 days, refreshed daily |
| Login rate limiting | ✅ Enabled (100 req/min per IP) |
| Role-based permissions (deny-by-default) | ✅ 12 NAPPD roles, granular permissions |
| Full audit log of sensitive actions | ✅ Admin → Audit |
| Security headers | ✅ See §5 |

**Actions for NAPPD:**
1. **Change the cPanel password** — the Webzim credentials were sent by email and should be treated as exposed. Also enable **2FA** on the cPanel account (Webzim knowledgebase has a guide).
2. **Replace the seeded admin account** (`admin@nappd.local`) — invite real staff accounts under **Admin → Users**, assign roles, then disable the seed account.
3. Never share staff passwords — the audit trail attributes every action to a named account.

---

## 7. Handing over to NAPPD staff

- **User guide PDF:** `docs/NAPPD-Digital-Platform-User-Guide.pdf` — plain-language guide for members and staff.
- **Admin login:** `https://www.nappd.org/login` → staff land on `/admin/dashboard`, members on `/member/dashboard`.
- **Content workflow:** everything the public sees is managed under Admin → Events / Programmes / Resources / News. Draft → Published → Archived.

---

## 8. Post-launch checklist

- [x] Vercel env vars updated (`NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL`) + redeployed — verified live on nappd.org
- [ ] Search Console verified + `sitemap.xml` submitted
- [ ] GA4 property created + `NEXT_PUBLIC_GA_MEASUREMENT_ID` set + realtime verified
- [ ] Request indexing for homepage in Search Console
- [ ] cPanel password changed + 2FA enabled
- [ ] Seed admin account replaced with real staff accounts
- [ ] Real NAPPD photography supplied → replace Pexels stock in `public/images/photos/` + homepage/programmes pages (see `docs/IMAGE_CREDITS.md`)
- [ ] Test a membership application end-to-end (apply → approve → member portal)
- [ ] Test enquiry form → admin inbox → reply
- [ ] Optional: configure `RESEND_API_KEY` for real transactional emails (currently logs in dev mode if absent)
