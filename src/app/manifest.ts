import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NAPPD Zimbabwe — National Association of Persons with Psychosocial Disabilities",
    short_name: "NAPPD Zimbabwe",
    description:
      "NAPPD advocates for the rights, dignity, inclusion and community-based recovery of persons with psychosocial disabilities in Zimbabwe. Nothing Without Us.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#102b46",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
