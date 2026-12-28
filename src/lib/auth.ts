import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin } from "better-auth/plugins/admin";
import { twoFactor } from "better-auth/plugins/two-factor";
import { getDb, schema } from "@/db";

/**
 * Central Better Auth instance.
 *
 * - Email + password authentication with verification
 * - Admin plugin: coarse account roles ("admin" for staff, "member" for members)
 * - Two-factor plugin: TOTP MFA for privileged staff
 * - Granular NAPPD permissions live in src/server/permissions.ts (deny-by-default)
 */
export const auth = betterAuth({
  appName: "NAPPD Zimbabwe",
  baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL,
  trustedOrigins: [
    process.env.NEXT_PUBLIC_APP_URL,
    "https://nappd.org",
    "https://www.nappd.org",
    "https://nappd-digital-platform.vercel.app",
  ].filter((o): o is string => Boolean(o)),
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    // Password reset / verification emails are queued via the email service
    // (see src/server/services/email.ts). When RESEND_API_KEY is absent the
    // service logs a development notice instead of sending.
    sendResetPassword: async ({ user: u, url }) => {
      const { sendEmail } = await import("@/server/services/email");
      await sendEmail({
        to: u.email,
        template: "password-reset",
        props: { name: u.name, url },
      });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    sendVerificationEmail: async ({ user: u, url }) => {
      const { sendEmail } = await import("@/server/services/email");
      await sendEmail({
        to: u.email,
        template: "email-verification",
        props: { name: u.name, url },
      });
    },
  },
  rateLimit: {
    enabled: true,
    window: 60, // seconds
    max: 100,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
    cookieCache: {
      enabled: true,
      maxAge: 60 * 5,
    },
  },
  advanced: {
    cookiePrefix: "nappd",
  },
  plugins: [
    admin({
      defaultRole: "member",
      adminRoles: ["admin"],
    }),
    twoFactor({
      issuer: "NAPPD Zimbabwe",
    }),
  ],
});

export type Auth = typeof auth;
