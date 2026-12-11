import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { TechnologyDetails } from "@/components/admin/details";
import { FlagToggle } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { technologyCategories } from "@/config/options";
import { visibilityStats } from "@/lib/admin-stats";
import { requirePermission } from "@/lib/session";
import { listTechnologies } from "@/services/technologies";
import { deleteTechnologyAction, moveTechnologyAction, setTechnologyPublishedAction } from "./actions";

export const metadata: Metadata = { title: "Technologies" };

export default async function TechnologiesAdminPage() {
  const actor = await requirePermission("content:write");
  const items = await listTechnologies(actor);
  const groups = technologyCategories
    .map((category) => ({ ...category, items: items.filter((item) => item.category === category.value) }))
    .filter((group) => group.items.length > 0);

  return (
    <>
      <AdminPageHeader
        title="Technologies"
        stats={visibilityStats(items)}
        description="The stack shown on the Technologies page and the home page, grouped by category."
        actions={
          <LinkButton href="/admin/technologies/new">
            <Plus aria-hidden="true" /> Add technology
          </LinkButton>
        }
      />
      {groups.length === 0 ? (
        <Card>
          <EmptyState title="No technologies yet" action={<LinkButton href="/admin/technologies/new">Add a technology</LinkButton>} />
        </Card>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <Card key={group.value} className="overflow-hidden">
              <DataTable
                caption={`${group.label} technologies`}
                title={group.label}
                rows={group.items}
                rowKey={(item) => item.id}
                pageSize={false}
                reorder={(item) => ({ label: item.name, action: moveTechnologyAction.bind(null, item.id) })}
                columns={[
                  {
                    key: "name",
                    header: "Name",
                    sortValue: (item) => item.name,
                    cell: (item) => (
                      <RecordCell title={item.name} href={`/admin/technologies/${item.id}`} image={item.logo?.src} fallback={item.name.charAt(0).toUpperCase()} />
                    ),
                  },
                  {
                    key: "published",
                    header: "Published",
                    sortValue: (item) => (item.isPublished ? 1 : 0),
                    cell: (item) => (
                      <FlagToggle checked={item.isPublished} label={`Published: ${item.name}`} action={setTechnologyPublishedAction.bind(null, item.id)} />
                    ),
                  },
                ]}
                actions={(item) => (
                  <TableActions label={item.name}>
                    <ViewAction label={item.name} title={item.name} description={group.label} editHref={`/admin/technologies/${item.id}`}>
                      <TechnologyDetails item={item} />
                    </ViewAction>
                    <EditAction href={`/admin/technologies/${item.id}`} label={item.name} />
                    <DeleteAction
                      action={deleteTechnologyAction.bind(null, item.id)}
                      label={item.name}
                      title="Delete this technology?"
                      body={
                        <>
                          <strong>{item.name}</strong> will be removed from the website.
                        </>
                      }
                    />
                  </TableActions>
                )}
              />
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
