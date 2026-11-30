import type { Metadata } from "next";
import { PageHeader, PageSection } from "@/components/public/page-header";
import { siteConfig } from "@/config/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How NAPPD Zimbabwe collects, uses and protects personal information.",
};

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy Notice" description="Version 1.0 (draft) — pending legal review and approval by NAPPD governance." />
      <PageSection>
        <div className="prose-nappd max-w-3xl text-muted-foreground">
          <h2>Who we are</h2>
          <p>
            {siteConfig.legalName} (&quot;NAPPD&quot;, &quot;we&quot;, &quot;us&quot;) is an
            organisation registered as a trust in Zimbabwe. This notice explains
            how we handle personal information collected through this website and
            our programmes.
          </p>
          <h2>What we collect</h2>
          <p>
            We collect only the information needed for the purpose you provide it
            for — for example, membership applications, event registrations,
            enquiries and newsletter subscriptions. We do <strong>not</strong>{" "}
            request diagnosis, medical history, medication details or national
            identification documents as part of standard membership applications.
          </p>
          <h2>How we use it</h2>
          <ul>
            <li>To process membership applications and maintain member records.</li>
            <li>To register you for events and communicate event details.</li>
            <li>To respond to enquiries and provide requested information.</li>
            <li>To send newsletters and announcements you have consented to.</li>
            <li>To meet legal and accountability obligations.</li>
          </ul>
          <h2>Your rights</h2>
          <p>
            You may request access to, correction of, or deletion of your personal
            information, and withdraw consent for communications at any time.
            Contact us via the <a href="/contact">enquiry form</a>.
          </p>
          <h2>Data protection</h2>
          <p>
            We handle personal data in line with Zimbabwe&apos;s Cyber and Data
            Protection Act. Sensitive information is restricted to authorised
            staff. We do not sell personal data or use third-party advertising
            trackers in member, donation or private portal areas.
          </p>
          <h2>Contact</h2>
          <p>
            For privacy questions or data subject requests, use our{" "}
            <a href="/contact">contact form</a> selecting &quot;Feedback&quot; or
            &quot;Other&quot;.
          </p>
          <p className="text-xs">
            This notice is a draft pending formal legal review. The current
            version is recorded in our privacy notice register.
          </p>
        </div>
      </PageSection>
    </>
  );
}
