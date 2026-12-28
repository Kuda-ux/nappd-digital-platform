const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.nappd.org";

/**
 * Schema.org JSON-LD for the organisation — helps Google understand
 * NAPPD as an entity (knowledge panel, rich results).
 */
export function OrganisationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "NGO",
    "@id": `${SITE_URL}/#organisation`,
    name: "National Association of Persons with Psychosocial Disabilities",
    alternateName: "NAPPD Zimbabwe",
    url: SITE_URL,
    logo: `${SITE_URL}/nappd-logo.png`,
    description:
      "NAPPD advocates for the rights, dignity, inclusion and community-based recovery of persons with psychosocial disabilities in Zimbabwe. Nothing Without Us.",
    slogan: "Nothing Without Us.",
    address: {
      "@type": "PostalAddress",
      addressCountry: "ZW",
    },
    areaServed: {
      "@type": "Country",
      name: "Zimbabwe",
    },
  };

  const website = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: "NAPPD Zimbabwe",
    publisher: { "@id": `${SITE_URL}/#organisation` },
    inLanguage: "en-ZW",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }}
      />
    </>
  );
}
