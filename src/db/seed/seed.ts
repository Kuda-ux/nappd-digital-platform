/**
 * Development seed script.
 *
 * IMPORTANT: All content inserted here is SYNTHETIC DEMONSTRATION DATA.
 * It must never be run against production. Run with:
 *   pnpm tsx src/db/seed/seed.ts
 *
 * Creates: provinces, roles/permissions, membership categories, thematic
 * areas, demo programmes/events/resources/news, and a development admin
 * account (admin@nappd.local — dev only, never reuse this password).
 */

// Load env before importing modules that read process.env
try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local optional when env vars are already set
}

import { getDb, schema } from "../index";
import {
  provinces,
  districts,
  ZIMBABWE_PROVINCES,
  ZIMBABWE_DISTRICTS,
  roles,
  permissions,
  rolePermissions,
  userRoles,
  membershipCategories,
  thematicAreas,
  programmes,
  projects,
  activities,
  events,
  resources,
  resourceCategories,
  posts,
  postCategories,
  memberOrganisations,
  navigationItems,
  siteSettings,
  staffProfiles,
  user,
} from "../schema";
import { PERMISSIONS, ROLE_PERMISSION_MATRIX, type NappdRoleKey } from "@/server/permissions";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";

const db = getDb();

async function seedProvinces() {
  const provByCode = new Map<string, string>();
  for (const [i, p] of ZIMBABWE_PROVINCES.entries()) {
    const [row] = await db
      .insert(provinces)
      .values({ name: p.name, code: p.code, sortOrder: i })
      .onConflictDoUpdate({ target: provinces.code, set: { name: p.name, sortOrder: i } })
      .returning();
    provByCode.set(p.code, row.id);
  }
  for (const [code, names] of Object.entries(ZIMBABWE_DISTRICTS)) {
    const provinceId = provByCode.get(code);
    if (!provinceId) continue;
    for (const name of names) {
      await db
        .insert(districts)
        .values({ provinceId, name })
        .onConflictDoNothing({ target: [districts.provinceId, districts.name] });
    }
  }
}

async function seedAccess() {
  // Permissions
  const permRows = Object.entries(PERMISSIONS).map(([key, description]) => ({
    key,
    description,
  }));
  await db.insert(permissions).values(permRows).onConflictDoNothing({ target: permissions.key });
  const permRecords = await db.select().from(permissions);
  const permIdByKey = new Map(permRecords.map((p) => [p.key, p.id]));

  // Roles
  const roleDefs: { key: NappdRoleKey; name: string; description: string }[] = [
    { key: "super_admin", name: "Super Administrator", description: "Full system access" },
    { key: "executive_director", name: "Executive Director", description: "Senior leadership oversight" },
    { key: "membership_officer", name: "Membership Officer", description: "Membership applications and records" },
    { key: "programme_officer", name: "Programme Officer", description: "Programmes, projects and activities" },
    { key: "mel_officer", name: "MEL Officer", description: "Monitoring, evaluation and learning" },
    { key: "communications_officer", name: "Communications Officer", description: "Content, news and announcements" },
    { key: "resource_manager", name: "Resource Manager", description: "Resource library and media" },
    { key: "event_coordinator", name: "Event Coordinator", description: "Events and attendance" },
    { key: "finance_officer", name: "Finance Officer", description: "Donations and reconciliation" },
    { key: "member_org_representative", name: "Member Organisation Representative", description: "Represents a member organisation" },
    { key: "individual_member", name: "Individual Member", description: "Individual NAPPD member" },
    { key: "restricted_auditor", name: "Restricted Auditor", description: "Read-only audit access" },
  ];
  for (const r of roleDefs) {
    await db
      .insert(roles)
      .values({ key: r.key, name: r.name, description: r.description })
      .onConflictDoNothing({ target: roles.key });
  }
  const roleRecords = await db.select().from(roles);
  const roleIdByKey = new Map(roleRecords.map((r) => [r.key, r.id]));

  // Role → permission grants
  const grants: { roleId: string; permissionId: string }[] = [];
  for (const [roleKey, perms] of Object.entries(ROLE_PERMISSION_MATRIX)) {
    const roleId = roleIdByKey.get(roleKey as NappdRoleKey);
    if (!roleId) continue;
    for (const p of perms) {
      const permissionId = permIdByKey.get(p);
      if (permissionId) grants.push({ roleId, permissionId });
    }
  }
  if (grants.length) {
    await db.insert(rolePermissions).values(grants).onConflictDoNothing();
  }

  return { roleIdByKey };
}

async function seedAdminUser(roleIdByKey: Map<string, string>) {
  const email = "admin@nappd.local";
  const password = "NappdDev2026!"; // DEV ONLY — never use in production

  const existing = await db.select().from(user).where(eq(user.email, email));
  let userId: string;
  if (existing.length === 0) {
    const res = await auth.api.signUpEmail({
      body: { email, password, name: "NAPPD Administrator (Dev)" },
    });
    userId = res.user.id;
  } else {
    userId = existing[0].id;
  }

  await db
    .update(user)
    .set({ role: "admin", emailVerified: true })
    .where(eq(user.id, userId));

  await db
    .insert(staffProfiles)
    .values({ userId, jobTitle: "System Administrator", department: "ICT" })
    .onConflictDoNothing({ target: staffProfiles.userId });

  const superAdminRoleId = roleIdByKey.get("super_admin");
  if (superAdminRoleId) {
    await db
      .insert(userRoles)
      .values({ userId, roleId: superAdminRoleId })
      .onConflictDoNothing();
  }

  console.log(`Dev admin: ${email} / ${password}`);
}

async function seedMembership() {
  const cats = [
    { key: "member_organisation" as const, name: "Member Organisation", requiresOrganisation: true, isActive: true, sortOrder: 1, description: "Organisations working in psychosocial disability inclusion." },
    { key: "individual_member" as const, name: "Individual Member", requiresOrganisation: false, isActive: true, sortOrder: 2, description: "Individual members of NAPPD." },
    { key: "associate_member" as const, name: "Associate Member", requiresOrganisation: false, isActive: true, sortOrder: 3, description: "Associate membership category (pending NAPPD approval)." },
    { key: "volunteer" as const, name: "Volunteer", requiresOrganisation: false, isActive: true, sortOrder: 4, description: "Volunteers supporting NAPPD activities." },
    { key: "professional_associate" as const, name: "Professional Associate", requiresOrganisation: false, isActive: false, sortOrder: 5, description: "Professional associates (pending NAPPD approval)." },
    { key: "development_partner" as const, name: "Development Partner", requiresOrganisation: true, isActive: false, sortOrder: 6, description: "Development partners (pending NAPPD approval)." },
  ];
  for (const c of cats) {
    await db.insert(membershipCategories).values(c).onConflictDoNothing({ target: membershipCategories.key });
  }
}

async function seedContent() {
  // Thematic areas — provisional focus areas pending organisational approval
  const areas = [
    { name: "Disability Rights & Inclusion", slug: "disability-rights-inclusion", sortOrder: 1 },
    { name: "Mental Health Awareness", slug: "mental-health-awareness", sortOrder: 2 },
    { name: "Community-Based Peer Support", slug: "community-peer-support", sortOrder: 3 },
    { name: "Independent Living", slug: "independent-living", sortOrder: 4 },
    { name: "Policy & Legislative Reform", slug: "policy-legislative-reform", sortOrder: 5 },
    { name: "Lived-Experience Leadership", slug: "lived-experience-leadership", sortOrder: 6 },
    { name: "Capacity Building", slug: "capacity-building", sortOrder: 7 },
    { name: "Youth Participation", slug: "youth-participation", sortOrder: 8 },
  ];
  for (const a of areas) {
    await db.insert(thematicAreas).values(a).onConflictDoNothing({ target: thematicAreas.slug });
  }

  // Resource categories
  const resCats = [
    { name: "Policy & Legislation", slug: "policy-legislation" },
    { name: "Training Materials", slug: "training-materials" },
    { name: "Research & Reports", slug: "research-reports" },
    { name: "Advocacy Toolkits", slug: "advocacy-toolkits" },
    { name: "Publications", slug: "publications" },
  ];
  for (const c of resCats) {
    await db.insert(resourceCategories).values(c).onConflictDoNothing({ target: resourceCategories.slug });
  }

  // Post categories
  const postCats = [
    { name: "News", slug: "news" },
    { name: "Announcements", slug: "announcements" },
    { name: "Events", slug: "events" },
    { name: "Advocacy Updates", slug: "advocacy-updates" },
  ];
  for (const c of postCats) {
    await db.insert(postCategories).values(c).onConflictDoNothing({ target: postCategories.slug });
  }
}

async function seedProgrammes() {
  // DEMO DATA — clearly synthetic, pending organisational approval
  const existing = await db.select().from(programmes).limit(1);
  if (existing.length) return;

  const areaRecords = await db.select().from(thematicAreas);
  const areaId = (slug: string) => areaRecords.find((a) => a.slug === slug)?.id ?? null;

  const [p1] = await db
    .insert(programmes)
    .values({
      name: "Community Mental Health Awareness (Demo)",
      slug: "community-mental-health-awareness-demo",
      description:
        "Synthetic demonstration programme for platform development. Pending organisational approval before publication.",
      thematicAreaId: areaId("mental-health-awareness"),
      status: "active",
      objectives: ["Raise community awareness", "Reduce stigma"],
      publicationStatus: "published",
      publishedAt: new Date(),
    })
    .returning();

  const [proj] = await db
    .insert(projects)
    .values({
      programmeId: p1.id,
      name: "Community Dialogues (Demo)",
      slug: "community-dialogues-demo",
      description: "Synthetic demonstration project.",
      status: "active",
      objectives: ["Facilitate community conversations"],
      publicationStatus: "published",
      publishedAt: new Date(),
    })
    .returning();

  await db.insert(activities).values({
    projectId: proj.id,
    name: "Pilot community dialogue (Demo)",
    activityDate: "2026-10-15",
    location: "Harare (demo)",
    status: "completed",
    plannedOutputs: ["Attendance register"],
    actualOutputs: ["Attendance register (synthetic)"],
  });
}

async function seedEvents() {
  const existing = await db.select().from(events).limit(1);
  if (existing.length) return;

  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  await db.insert(events).values([
    {
      title: "NAPPD Annual General Meeting (Demo)",
      slug: "nappd-annual-general-meeting-demo",
      description: "Synthetic demonstration event. Details pending organisational confirmation.",
      eventType: "conference",
      startAt: new Date(now + 30 * day),
      endAt: new Date(now + 31 * day),
      venue: "Harare (venue TBC)",
      isOnline: false,
      capacity: 100,
      eligibility: "public",
      status: "published",
      publishedAt: new Date(),
    },
    {
      title: "Peer Support Facilitator Webinar (Demo)",
      slug: "peer-support-facilitator-webinar-demo",
      description: "Synthetic demonstration webinar.",
      eventType: "webinar",
      startAt: new Date(now + 14 * day),
      isOnline: true,
      capacity: 50,
      eligibility: "public",
      status: "published",
      publishedAt: new Date(),
    },
  ]);
}

async function seedResources() {
  const existing = await db.select().from(resources).limit(1);
  if (existing.length) return;
  const cats = await db.select().from(resourceCategories);
  const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? null;

  await db.insert(resources).values([
    {
      title: "Understanding Psychosocial Disability — Information Guide (Demo)",
      slug: "understanding-psychosocial-disability-demo",
      description: "Synthetic demonstration resource pending organisational approval.",
      publisher: "NAPPD (demo)",
      language: "en",
      categoryId: catId("publications"),
      format: "html",
      externalUrl: "https://example.com",
      licence: "CC BY-NC-SA 4.0 (demo)",
      accessLevel: "public",
      status: "published",
      tags: ["disability", "awareness"],
    },
    {
      title: "Community Facilitation Training Pack (Demo)",
      slug: "community-facilitation-training-pack-demo",
      description: "Synthetic demonstration training material.",
      publisher: "NAPPD (demo)",
      language: "en",
      categoryId: catId("training-materials"),
      format: "pdf",
      accessLevel: "members",
      status: "published",
      tags: ["training", "facilitation"],
    },
  ]);
}

async function seedNews() {
  const existing = await db.select().from(posts).limit(1);
  if (existing.length) return;
  const cats = await db.select().from(postCategories);
  const catId = (slug: string) => cats.find((c) => c.slug === slug)?.id ?? null;

  await db.insert(posts).values([
    {
      title: "Welcome to the NAPPD Digital Platform (Demo)",
      slug: "welcome-to-nappd-digital-platform-demo",
      excerpt: "Synthetic demonstration article for platform development.",
      body: "<p>This is placeholder content used during development. It will be replaced by verified organisational communications once approved.</p>",
      categoryId: catId("announcements"),
      status: "published",
      publishedAt: new Date(),
      authorName: "NAPPD Communications (demo)",
      isFeatured: true,
    },
    {
      title: "NAPPD Marks Progress in Community Inclusion Work (Demo)",
      slug: "nappd-progress-community-inclusion-demo",
      excerpt: "Synthetic demonstration news item.",
      body: "<p>Placeholder content for development purposes only.</p>",
      categoryId: catId("news"),
      status: "published",
      publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      authorName: "NAPPD Communications (demo)",
    },
  ]);
}

async function seedMemberOrgs() {
  const existing = await db.select().from(memberOrganisations).limit(1);
  if (existing.length) return;
  const prov = await db.select().from(provinces).where(eq(provinces.code, "HA"));
  await db.insert(memberOrganisations).values({
    name: "Harare Peer Support Network (Demo)",
    shortName: "HPSN",
    organisationType: "community_based_organisation",
    provinceId: prov[0]?.id,
    email: "info@hpsn.demo",
    description: "Synthetic demonstration member organisation.",
    status: "active",
  });
}

async function seedSettings() {
  const settings = [
    { key: "organisation.name", value: "National Association of Persons with Psychosocial Disabilities", isPublic: true },
    { key: "organisation.abbreviation", value: "NAPPD", isPublic: true },
    { key: "organisation.founded", value: "2021", isPublic: true },
    { key: "contact.email", value: "", isPublic: true },
    { key: "contact.phone", value: "", isPublic: true },
    { key: "contact.address", value: "", isPublic: true },
    { key: "privacy.current_version", value: "1.0-draft", isPublic: true },
    { key: "donations.enabled", value: false, isPublic: true },
    { key: "demo_mode", value: true, isPublic: false },
  ];
  for (const s of settings) {
    await db.insert(siteSettings).values(s).onConflictDoNothing({ target: siteSettings.key });
  }
}

async function seedNavigation() {
  const existing = await db.select().from(navigationItems).limit(1);
  if (existing.length) return;

  const primary = [
    ["Home", "/"],
    ["About NAPPD", "/about"],
    ["Our Work", "/programmes"],
    ["Events", "/events"],
    ["News & Stories", "/news"],
    ["Resources", "/resources"],
    ["Contact Us", "/contact"],
  ];
  const footer = [
    ["About NAPPD", "/about"],
    ["Mission and Objectives", "/mission-and-objectives"],
    ["Programmes and Projects", "/programmes"],
    ["News and Activities", "/news"],
    ["Become a Member", "/membership/apply"],
    ["Events", "/events"],
    ["Resources", "/resources"],
    ["Donate", "/donate"],
    ["Member Login", "/login"],
    ["Contact Us", "/contact"],
    ["Privacy Policy", "/privacy"],
    ["Accessibility", "/accessibility"],
    ["Terms of Use", "/terms"],
  ];

  await db.insert(navigationItems).values([
    ...primary.map(([label, href], i) => ({
      label,
      href,
      location: "primary",
      sortOrder: i,
      isActive: true,
    })),
    ...footer.map(([label, href], i) => ({
      label,
      href,
      location: "footer",
      sortOrder: i,
      isActive: true,
    })),
  ]);
}

async function main() {
  console.log("Seeding NAPPD database (DEVELOPMENT DATA ONLY)...");
  await seedProvinces();
  const { roleIdByKey } = await seedAccess();
  await seedAdminUser(roleIdByKey);
  await seedMembership();
  await seedContent();
  await seedProgrammes();
  await seedEvents();
  await seedResources();
  await seedNews();
  await seedMemberOrgs();
  await seedSettings();
  await seedNavigation();
  console.log("Seed complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
