import type { Metadata } from "next";
import { Manrope, Inter, Source_Serif_4 } from "next/font/google";
import { SiteAnalytics } from "@/components/site-analytics";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://www.nappd.org";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "NAPPD Zimbabwe — National Association of Persons with Psychosocial Disabilities",
    template: "%s | NAPPD Zimbabwe",
  },
  description:
    "NAPPD advocates for the rights, dignity, inclusion and community-based recovery of persons with psychosocial disabilities in Zimbabwe. Nothing Without Us.",
  applicationName: "NAPPD Zimbabwe",
  category: "nonprofit",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "NAPPD Zimbabwe",
    locale: "en_ZW",
    url: siteUrl,
    title: "NAPPD Zimbabwe — National Association of Persons with Psychosocial Disabilities",
    description:
      "Advancing the rights, dignity and inclusion of persons with psychosocial disabilities in Zimbabwe. Nothing Without Us.",
  },
  twitter: {
    card: "summary_large_image",
    title: "NAPPD Zimbabwe — National Association of Persons with Psychosocial Disabilities",
    description:
      "Advancing the rights, dignity and inclusion of persons with psychosocial disabilities in Zimbabwe. Nothing Without Us.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-ZW"
      className={`${manrope.variable} ${inter.variable} ${sourceSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-body">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
