/**
 * Site-wide configuration. Values here are provisional engineering defaults —
 * verified organisational details live in the database (site_settings) and are
 * editable by authorised staff via the admin portal.
 */
export const siteConfig = {
  name: "NAPPD Zimbabwe",
  legalName: "National Association of Persons with Psychosocial Disabilities",
  abbreviation: "NAPPD",
  country: "Zimbabwe",
  tagline: "Rights. Dignity. Inclusion.",
  slogan: "Nothing About Us Without Us.",
  description:
    "NAPPD is Zimbabwe's umbrella organisation advocating for the rights, dignity, inclusion, participation and community-based recovery of persons with psychosocial disabilities.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  // Verified contact details are populated from the CMS once confirmed.
  // Do not hardcode unverified contact information here.
  contact: {
    email: "" as string,
    phone: "" as string,
    whatsapp: "" as string,
    address: "" as string,
    officeHours: "" as string,
  },
  social: {
    twitter: "https://x.com/_NAPPD",
  } as Record<string, string>,
  founded: "2021",
  timezone: "Africa/Harare",
  currencies: ["USD", "ZiG"] as const,
};

export type SiteConfig = typeof siteConfig;
