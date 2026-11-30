import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { getSessionUser } from "@/server/permissions";

export const metadata: Metadata = { title: "Member Login" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  const { next } = await searchParams;
  if (user) redirect(next?.startsWith("/") ? next : user.role === "admin" ? "/admin" : "/member");
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/40 px-4 py-16">
      <div className="w-full max-w-md">
        <div className="rounded-lg border border-border bg-card p-8 shadow-sm">
          <h1 className="font-heading text-2xl font-bold text-foreground">Sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Access the NAPPD member portal or staff administration portal.
          </p>
          <LoginForm next={next} />
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Not a member yet?{" "}
            <a href="/membership/apply" className="font-semibold text-primary underline">Apply for membership</a>
          </p>
        </div>
      </div>
    </main>
  );
}
