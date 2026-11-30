import type { Metadata } from "next";
import { PageHeader, PageSection } from "@/components/public/page-header";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "NAPPD's commitment to digital accessibility — WCAG 2.2 AA.",
};

export default function AccessibilityPage() {
  return (
    <>
      <PageHeader
        eyebrow="Accessibility"
        title="Accessibility Statement"
        description="NAPPD is committed to making this platform accessible to everyone, including persons with disabilities."
      />
      <PageSection>
        <div className="prose-nappd max-w-3xl text-muted-foreground">
          <h2>Our commitment</h2>
          <p>
            We aim to conform to the Web Content Accessibility Guidelines (WCAG)
            2.2 Level AA across our public website, member portal and staff
            portal. Accessibility is a core product requirement — not an overlay
            or afterthought.
          </p>
          <h2>What we do</h2>
          <ul>
            <li>Semantic HTML and logical heading structures.</li>
            <li>Full keyboard navigation with visible focus indicators.</li>
            <li>Skip links, accessible forms and clear error messages.</li>
            <li>Text alternatives for meaningful images.</li>
            <li>Respect for <code>prefers-reduced-motion</code>.</li>
            <li>Responsive layouts that reflow on small screens.</li>
            <li>Plain language and predictable navigation.</li>
            <li>Accessible event registration with optional accommodation requests that never require disclosure of a diagnosis.</li>
          </ul>
          <h2>Known limitations</h2>
          <p>
            Some older PDF documents may not be fully accessible. We are
            progressively adding accessible HTML alternatives and will indicate
            accessibility information on each resource.
          </p>
          <h2>Feedback</h2>
          <p>
            If you encounter an accessibility barrier, please tell us via the{" "}
            <a href="/contact">contact form</a>. We treat accessibility feedback
            as high priority.
          </p>
          <h2>Testing</h2>
          <p>
            We test with automated tools, keyboard-only navigation and plan to
            include persons with lived experience in user acceptance testing.
          </p>
        </div>
      </PageSection>
    </>
  );
}
