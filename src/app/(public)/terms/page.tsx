import type { Metadata } from "next";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "Terms governing use of the NAPPD Zimbabwe website and platforms.",
};

export default function TermsPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Terms of Use" description="Please read these terms before using the NAPPD digital platform." />
      <PageSection>
        <div className="prose-nappd max-w-3xl text-muted-foreground">
          <h2>Acceptance</h2>
          <p>
            By using this website you agree to these terms. If you do not agree,
            please do not use the platform.
          </p>
          <h2>Content</h2>
          <p>
            Content on this site is provided for general information about
            NAPPD&apos;s work. Unless clearly marked as verified organisational
            content, material may be in draft and subject to change. Nothing on
            this site constitutes medical, legal or professional advice.
          </p>
          <h2>Not an emergency service</h2>
          <p>
            NAPPD is not an emergency or clinical service. If you are in crisis,
            contact your nearest health facility or emergency services.
          </p>
          <h2>User accounts</h2>
          <p>
            Member and staff accounts are personal and must not be shared.
            You are responsible for keeping your credentials secure. We may
            suspend accounts that misuse the platform.
          </p>
          <h2>Acceptable use</h2>
          <ul>
            <li>Do not attempt unauthorised access to any part of the platform.</li>
            <li>Do not submit unlawful, harmful or misleading content.</li>
            <li>Do not scrape or bulk-download restricted content.</li>
          </ul>
          <h2>Intellectual property</h2>
          <p>
            NAPPD materials are protected by applicable law. You may share links
            and quote with attribution; reproduction requires permission.
          </p>
          <h2>Changes</h2>
          <p>
            We may update these terms from time to time. Continued use after
            changes constitutes acceptance.
          </p>
        </div>
      </PageSection>
    </>
  );
}
