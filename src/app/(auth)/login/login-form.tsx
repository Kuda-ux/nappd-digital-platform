"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Field, Input } from "@/components/ui/field";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    const { error: err } = await authClient.signIn.email({
      email: String(fd.get("email")),
      password: String(fd.get("password")),
    });
    if (err) {
      setError(err.message ?? "Sign in failed. Check your credentials.");
      setLoading(false);
      return;
    }
    router.push(next?.startsWith("/") ? next : "/member");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <Field label="Email" htmlFor="email" required>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Password" htmlFor="password" required>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </Field>
      {error && <p className="text-sm font-medium text-destructive" role="alert">{error}</p>}
      <button type="submit" disabled={loading} className="w-full rounded-md bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50">
        {loading ? "Signing in…" : "Sign in"}
      </button>
      <a href="/login/forgot" className="block text-center text-sm text-muted-foreground hover:text-primary">
        Forgot your password?
      </a>
    </form>
  );
}
