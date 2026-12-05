import { getDb } from "@/db";
import { user, roles, userRoles, rolePermissions } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { formatDate, cn } from "@/lib/utils";
import { UserRoleControls } from "./role-controls";
import { getSessionUser } from "@/server/permissions";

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
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl font-bold">Users & roles</h1>
        <p className="mt-1 text-muted-foreground">
          Staff access is controlled by NAPPD roles. Better Auth &quot;admin&quot; users can sign in to this portal; role assignments determine what they can do.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-bold">Staff users</h2>
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">User</th>
                <th className="px-4 py-3 text-left font-semibold">Portal role</th>
                <th className="px-4 py-3 text-left font-semibold">NAPPD roles</th>
                <th className="px-4 py-3 text-left font-semibold">Joined</th>
                <th className="px-4 py-3 text-left font-semibold">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {userRows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No users.</td></tr>
              )}
              {userRows.map(({ u }) => {
                const assigned = rolesByUser.get(u.id) ?? [];
                const isSelf = u.id === sessionUser?.id;
                return (
                  <tr key={u.id} className="border-b border-border last:border-0 align-top hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <span className="font-semibold">{u.name}</span>
                      <span className="block text-xs text-muted-foreground">{u.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold capitalize", u.role === "admin" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {assigned.length === 0 && <span className="text-xs text-muted-foreground">None</span>}
                        {assigned.map((r) => (
                          <span key={r.roleId} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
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
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      {u.banned ? (
                        <span className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-bold text-destructive">Banned</span>
                      ) : (
                        <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success">Active</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {!isSelf && (
                        <UserRoleControls userId={u.id} availableRoles={roleRows.map((r) => ({ key: r.role.key, name: r.role.name }))} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xl font-bold">Roles & permissions</h2>
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Role</th>
                <th className="px-4 py-3 text-left font-semibold">Key</th>
                <th className="px-4 py-3 text-left font-semibold">Permissions</th>
                <th className="px-4 py-3 text-left font-semibold">Description</th>
              </tr>
            </thead>
            <tbody>
              {roleRows.map(({ role, permCount }) => (
                <tr key={role.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 font-semibold">{role.name}</td>
                  <td className="px-4 py-3"><code className="rounded bg-muted px-1.5 py-0.5 text-xs">{role.key}</code></td>
                  <td className="px-4 py-3">{Number(permCount)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{role.description ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
