# NAPPD Digital Platform

Enterprise full-stack platform for the **National Association of Persons with
Psychosocial Disabilities (NAPPD), Zimbabwe**.

## Stack

- **Next.js 16** (App Router, Turbopack) · React 19 · TypeScript strict
- **Tailwind CSS 4** with a semantic design-token system
- **Neon PostgreSQL** via `@neondatabase/serverless` + **Drizzle ORM**
- **Better Auth** (email/password, admin plugin, TOTP two-factor)
- Resend (transactional email), Vercel-ready

## Modules

| Area | Status |
|---|---|
| Public website (home, about, mission, programmes, news, events, resources, contact, membership, donate, legal) | Implemented |
| Member portal (`/member`) | Implemented (dashboard, profile, membership, events, resources, settings) |
| Admin portal (`/admin`) | Implemented — live data + management UIs for all modules |
| Membership CRM + application workflow | Implemented — review queue, approve/decline/info-request, audit logging |
| Events, resources, donations, programmes, news, enquiries, users/roles, audit, reports, settings | Implemented — live admin management UIs |

## Getting started

```bash
pnpm install
cp .env.example .env.local   # fill in values (see below)
pnpm db:migrate              # apply Drizzle migrations to Neon
pnpm db:seed                 # dev-only seed data (DEVELOPMENT ONLY)
pnpm dev
```

### Environment variables

See `.env.example`. Minimum for local dev:

- `DATABASE_URL` — Neon pooled connection string
- `DATABASE_URL_UNPOOLED` — direct connection (used by drizzle-kit)
- `BETTER_AUTH_SECRET` — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` — `http://localhost:3000`

Dev admin account after seeding: `admin@nappd.local` / `NappdDev2026!`
(**development only — never reuse in production**).

## Database

- Migrations live in `src/db/migrations/` (Drizzle Kit, journaled).
- Schema modules in `src/db/schema/` — 75 tables across auth/RBAC,
  membership, geography, content/CMS, programmes, MEL, events, resources,
  donations, communications and governance.
- `pnpm db:generate` to create a migration, `pnpm db:migrate` to apply.

## Deployment (Vercel)

The repo is linked to a Vercel project for automatic deployments on push to
`main`. Required production env vars are listed in `.env.example` — set them in
Vercel Project → Settings → Environment Variables. The app builds with
`pnpm build` (Turbopack). No build-time DB access is required; pages are
dynamic (`force-dynamic`).

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Dev server (Turbopack) |
| `pnpm build` | Production build |
| `pnpm lint` | ESLint |
| `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:seed` | Database tooling |
| `pnpm test` | Vitest unit/component tests |

## Documentation

`docs/` contains organisation knowledge, decisions (`DECISIONS.md`), and
technical/deployment guides. `AGENTS.md` holds repo-specific agent rules.
