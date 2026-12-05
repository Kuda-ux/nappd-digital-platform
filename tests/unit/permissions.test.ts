import { describe, it, expect } from "vitest";
import { PERMISSIONS, ROLE_PERMISSION_MATRIX, type NappdRoleKey } from "@/server/permissions";

const VALID_ROLES: NappdRoleKey[] = [
  "super_admin",
  "executive_director",
  "membership_officer",
  "programme_officer",
  "mel_officer",
  "communications_officer",
  "resource_manager",
  "event_coordinator",
  "finance_officer",
  "member_org_representative",
  "individual_member",
  "restricted_auditor",
];

describe("permission matrix", () => {
  it("covers every defined role", () => {
    for (const role of VALID_ROLES) {
      expect(ROLE_PERMISSION_MATRIX[role], `missing matrix entry for ${role}`).toBeDefined();
    }
  });

  it("only grants permissions that exist in PERMISSIONS", () => {
    const valid = new Set(Object.keys(PERMISSIONS));
    for (const [role, perms] of Object.entries(ROLE_PERMISSION_MATRIX)) {
      for (const p of perms) {
        expect(valid.has(p), `${role} grants unknown permission ${p}`).toBe(true);
      }
    }
  });

  it("super_admin has every permission", () => {
    expect(ROLE_PERMISSION_MATRIX.super_admin.length).toBe(Object.keys(PERMISSIONS).length);
  });

  it("member-facing roles have no staff permissions", () => {
    expect(ROLE_PERMISSION_MATRIX.individual_member).toHaveLength(0);
    expect(ROLE_PERMISSION_MATRIX.member_org_representative).toHaveLength(0);
  });

  it("finance_officer cannot approve memberships", () => {
    expect(ROLE_PERMISSION_MATRIX.finance_officer).not.toContain("membership.approve");
  });
});
