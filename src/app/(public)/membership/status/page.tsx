import type { Metadata } from "next";
import { PageHeader } from "@/components/public/page-header";
import { StatusLookup } from "./lookup";

export const metadata: Metadata = {
  title: "Application Status",
  description: "Check the status of your NAPPD membership application.",
};

export const dynamic = "force-dynamic";

export default async function StatusPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  return (
    <>
      <PageHeader eyebrow="Membership" title="Application Status" description="Enter your application reference to check its status." />
      <section className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <StatusLookup initialRef={ref ?? ""} />
      </section>
    </>
  );
}
