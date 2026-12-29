/**
 * Curated website-content fields editable by staff in Admin → Settings.
 * Each entry maps a friendly label to a site_settings key.
 * Values are plain strings; blank means "use the built-in default".
 */
export type SiteContentField = {
  key: string;
  label: string;
  hint?: string;
  multiline?: boolean;
  placeholder?: string;
};

export type SiteContentGroup = {
  title: string;
  description: string;
  fields: SiteContentField[];
};

export const SITE_CONTENT_GROUPS: SiteContentGroup[] = [
  {
    title: "Homepage",
    description: "The main banner and welcome section visitors see first.",
    fields: [
      {
        key: "site.heroTitle",
        label: "Hero headline",
        hint: "The large headline at the top of the homepage.",
        placeholder: "Advancing the rights, dignity and inclusion of persons with psychosocial disabilities.",
      },
      {
        key: "site.heroSubtitle",
        label: "Hero introduction",
        hint: "Short paragraph under the headline.",
        multiline: true,
      },
      {
        key: "site.heroImage",
        label: "Hero image",
        hint: "Image path or URL — e.g. /images/photos/hero-community.jpg or /api/media/{id} from the Media Library.",
        placeholder: "/images/photos/hero-community.jpg",
      },
      {
        key: "site.welcomeTitle",
        label: "Welcome section heading",
        placeholder: "A movement led by lived experience",
      },
      {
        key: "site.welcomeBody",
        label: "Welcome section text",
        hint: "Separate paragraphs with a blank line.",
        multiline: true,
      },
      {
        key: "site.vision",
        label: "Vision statement",
        hint: "Shown in the navy vision & mission band on the homepage.",
        multiline: true,
      },
      {
        key: "site.mission",
        label: "Mission statement",
        hint: "Shown beside the vision on the homepage.",
        multiline: true,
      },
    ],
  },
  {
    title: "About page",
    description: "Introductory text shown under the About NAPPD heading.",
    fields: [
      {
        key: "site.aboutIntro",
        label: "About introduction",
        multiline: true,
      },
    ],
  },
  {
    title: "Contact details",
    description: "Shown on the Contact page and used across the site.",
    fields: [
      { key: "contact.email", label: "Email address", placeholder: "info@nappd.org.zw" },
      { key: "contact.phone", label: "Phone", placeholder: "+263 242 000 000" },
      { key: "contact.whatsapp", label: "WhatsApp", placeholder: "+263 7XX XXX XXX" },
      { key: "contact.address", label: "Physical address", multiline: true },
      { key: "contact.officeHours", label: "Office hours", placeholder: "Mon–Fri, 8am–4:30pm" },
    ],
  },
  {
    title: "Social media",
    description: "Full profile URLs — shown as links in the footer.",
    fields: [
      { key: "social.facebook", label: "Facebook", placeholder: "https://facebook.com/..." },
      { key: "social.instagram", label: "Instagram", placeholder: "https://instagram.com/..." },
      { key: "social.linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/..." },
      { key: "social.twitter", label: "X / Twitter", placeholder: "https://x.com/..." },
      { key: "social.youtube", label: "YouTube", placeholder: "https://youtube.com/@..." },
    ],
  },
  {
    title: "Announcement bar",
    description: "Optional message shown at the very top of every public page.",
    fields: [
      {
        key: "site.announcement",
        label: "Announcement text",
        hint: "Leave blank to hide the bar. Example: Now recruiting members for the 2027 programme cycle.",
        multiline: true,
      },
    ],
  },
];

export const SITE_CONTENT_KEYS = SITE_CONTENT_GROUPS.flatMap((g) => g.fields.map((f) => f.key));
