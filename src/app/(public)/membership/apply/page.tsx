import type { Metadata } from "next";
import { PageHeader } from "@/components/public/page-header";
import { MembershipWizard } from "./wizard";

export const metadata: Metadata = {
  title: "Apply for Membership",
  description: "Apply for NAPPD membership — organisations and individuals welcome.",
};

export const dynamic = "force-dynamic";

export default function ApplyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Membership"
        title="Membership Application"
        description="Complete the steps below to apply for NAPPD membership. You will receive a reference number to track your application."
      />
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <MembershipWizard />
      </section>
    </>
  );
}
