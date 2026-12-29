import { getDb } from "@/db";
import { navigationItems } from "@/db/schema";
import { asc } from "drizzle-orm";
import { ListTree } from "lucide-react";
import { PageHeader, Card, EmptyState, DataTable, Th, Td, Tr, StatusBadge } from "@/components/admin/ui";
import { NavManager, type NavItem } from "./nav-manager";

export const dynamic = "force-dynamic";

export default async function NavigationPage() {
  const db = getDb();
  const rows = await db.select().from(navigationItems).orderBy(asc(navigationItems.location), asc(navigationItems.sortOrder));

  const items: NavItem[] = rows.map((r) => ({
    id: r.id,
    label: r.label,
    href: r.href,
    location: r.location,
    parentId: r.parentId,
    sortOrder: r.sortOrder,
    isActive: r.isActive,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Navigation"
        description="Manage the website menu. Items marked active appear on the public site — header uses 'primary', footer uses 'footer'. If no items exist, the default menu is shown."
      />
      <Card className="p-5">
        {items.length === 0 ? (
          <EmptyState
            icon={ListTree}
            title="Using the default menu"
            description="No custom items yet — the site is showing the built-in navigation. Add items below to take control."
          />
        ) : null}
        <NavManager items={items} />
      </Card>
      {items.length > 0 && (
        <Card>
          <DataTable
            minWidth="40rem"
            head={
              <>
                <Th>Label</Th>
                <Th>Link</Th>
                <Th>Location</Th>
                <Th>Order</Th>
                <Th>Status</Th>
              </>
            }
          >
            {items.map((i) => (
              <Tr key={i.id}>
                <Td className="font-semibold">{i.label}</Td>
                <Td className="font-mono text-xs text-muted-foreground">{i.href}</Td>
                <Td className="capitalize">{i.location}</Td>
                <Td>{i.sortOrder}</Td>
                <Td><StatusBadge status={i.isActive ? "active" : "inactive"} /></Td>
              </Tr>
            ))}
          </DataTable>
        </Card>
      )}
    </div>
  );
}
