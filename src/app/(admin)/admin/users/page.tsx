import { ShieldCheck } from "lucide-react";
import { getDb } from "@/db";
import { user, roles, userRoles, rolePermissions } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDate } from "@/lib/utils";
import { UserRoleControls } from "./role-controls";
import { getSessionUser } from "@/server/permissions";
import {
  PageHeader,
  Card,
  CardHeader,
  DataTable,
  Th,
  Td,
  Tr,
  StatusBadge,
  EmptyState,
} from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const db = getDb();
  const sessionUser = await getSessionUser();

  const userRows = await db.select({ u: user }).from(user).orderBy(desc(user.createdAt)).limit(200);

  const roleRows = await db
    .select({
      role: roles,
      permCount: sql<number>`(select count(*) from ${rolePermissions} where ${rolePermissions.roleId} = ${roles.id})`,
    })
    .from(roles)
    .orderBy(roles.key);

  const userRoleRows = await db
    .select({ userId: userRoles.userId, roleId: userRoles.roleId, roleKey: roles.key, roleName: roles.name })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id));

  const rolesByUser = new Map<string, { roleId: string; key: string; name: string }[]>();
  for (const r of userRoleRows) {
    const list = rolesByUser.get(r.userId) ?? [];
    list.push({ roleId: r.roleId, key: r.roleKey, name: r.roleName });
    rolesByUser.set(r.userId, list);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & roles"
        description="Staff access is controlled by NAPPD roles. Portal sign-in plus role assignments determine what each user can do."
      />

      <Card>
        <CardHeader title="Staff users" description={`${userRows.length} account(s)`} />
        <DataTable
          bare
          minWidth="56rem"
          isEmpty={userRows.length === 0}
          emptyColSpan={6}
          empty={
            <EmptyState
              icon={ShieldCheck}
              title="No users"
              description="Staff accounts will appear here once created."
            />
          }
          head={
            <>
              <Th>User</Th>
              <Th>Portal role</Th>
              <Th>NAPPD roles</Th>
              <Th>Joined</Th>
              <Th>Status</Th>
              <Th className="text-right">Actions</Th>
            </>
          }
        >
          {userRows.map(({ u }) => {
            const assigned = rolesByUser.get(u.id) ?? [];
            const isSelf = u.id === sessionUser?.id;
            return (
              <Tr key={u.id} className="align-top">
                <Td>
                  <span className="font-semibold text-foreground">{u.name}</span>
                  <span className="block text-xs text-muted-foreground">{u.email}</span>
                </Td>
                <Td>
                  <StatusBadge status={u.role} label={u.role} tone={u.role === "admin" ? "info" : "muted"} />
                </Td>
                <Td>
                  <div className="flex flex-wrap gap-1.5">
                    {assigned.length === 0 && <span className="text-xs text-muted-foreground">None</span>}
                    {assigned.map((r) => (
                      <span
                        key={r.roleId}
                        className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold"
                      >
                        {r.name}
                        {!isSelf && (
                          <form action={async (fd) => { "use server"; const { revokeUserRole } = await import("./actions"); await revokeUserRole(fd); }}>
                            <input type="hidden" name="userId" value={u.id} />
                            <input type="hidden" name="roleId" value={r.roleId} />
                            <button type="submit" className="text-muted-foreground hover:text-destructive" aria-label={`Remove ${r.name}`}>×</button>
                          </form>
                        )}
                      </span>
                    ))}
                  </div>
                </Td>
                <Td className="text-muted-foreground">{formatDate(u.createdAt)}</Td>
                <Td>
                  <StatusBadge status={u.banned ? "suspended" : "active"} label={u.banned ? "Banned" : "Active"} />
                </Td>
                <Td className="text-right">
                  {!isSelf && (
                    <UserRoleControls userId={u.id} availableRoles={roleRows.map((r) => ({ key: r.role.key, name: r.role.name }))} />
                  )}
                </Td>
              </Tr>
            );
          })}
        </DataTable>
      </Card>

      <Card>
        <CardHeader
          title="Roles & permissions"
          description="NAPPD roles and the number of permissions each grants."
        />
        <DataTable
          bare
          minWidth="44rem"
          head={
            <>
              <Th>Role</Th>
              <Th>Key</Th>
              <Th>Permissions</Th>
              <Th>Description</Th>
            </>
          }
        >
          {roleRows.map(({ role, permCount }) => (
            <Tr key={role.id}>
              <Td className="font-semibold">{role.name}</Td>
              <Td>
                <code className="rounded-md bg-muted px-1.5 py-0.5 text-xs">{role.key}</code>
              </Td>
              <Td className="font-semibold">{Number(permCount)}</Td>
              <Td className="text-muted-foreground">{role.description ?? "—"}</Td>
            </Tr>
          ))}
        </DataTable>
      </Card>
    </div>
  );
}
