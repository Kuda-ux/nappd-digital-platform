"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SignOutButton({
  className,
  redirectTo = "/",
  label = "Sign out",
  variant,
  size,
  iconOnly = false,
}: {
  className?: string;
  redirectTo?: string;
  label?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "accent" | "destructive";
  size?: "sm" | "md" | "lg";
  iconOnly?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        try {
          await signOut();
        } finally {
          router.push(redirectTo);
          router.refresh();
        }
      }}
      className={cn(
        variant || size
          ? buttonClass(variant ?? "outline", size ?? "sm")
          : "rounded-md border border-border px-3 py-1.5 text-sm font-semibold hover:bg-muted",
        iconOnly && "!px-2",
        className
      )}
      title={iconOnly ? label : undefined}
      aria-label={iconOnly ? label : undefined}
    >
      {iconOnly ? <LogOut className="h-4 w-4" aria-hidden="true" /> : pending ? "Signing out…" : label}
    </button>
  );
}
