import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MediaThumb } from "@/components/admin/MediaThumb";
import { ActionButton, FlagToggle, MoveButtons } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card, CardHeader } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { technologyCategories } from "@/config/options";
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
            <Card key={group.value}>
              <CardHeader title={group.label} description={`${group.items.length} item${group.items.length === 1 ? "" : "s"}`} />
              <Table>
                <THead>
                  <tr>
                    <TH className="w-20">Order</TH>
                    <TH>Name</TH>
                    <TH>Published</TH>
                    <TH className="text-right">Actions</TH>
                  </tr>
                </THead>
                <tbody>
                  {group.items.map((item, index) => (
                    <TR key={item.id}>
                      <TD>
                        <MoveButtons label={item.name} action={moveTechnologyAction.bind(null, item.id)} isFirst={index === 0} isLast={index === group.items.length - 1} />
                      </TD>
                      <TD>
                        <div className="flex items-center gap-3">
                          {item.logo ? (
                            <MediaThumb src={item.logo.src} alt="" className="size-8 shrink-0" />
                          ) : (
                            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-ink-100 text-xs font-semibold text-ink-500" aria-hidden="true">
                              {item.name.charAt(0)}
                            </span>
                          )}
                          <Link href={`/admin/technologies/${item.id}`} className="font-medium text-ink-950 hover:text-accent-700">
                            {item.name}
                          </Link>
                        </div>
                      </TD>
                      <TD>
                        <FlagToggle checked={item.isPublished} label={`Published: ${item.name}`} action={setTechnologyPublishedAction.bind(null, item.id)} />
                      </TD>
                      <TD>
                        <div className="flex justify-end gap-2">
                          <LinkButton href={`/admin/technologies/${item.id}`} variant="secondary" size="sm">
                            Edit
                          </LinkButton>
                          <ActionButton
                            action={deleteTechnologyAction.bind(null, item.id)}
                            variant="ghost"
                            ariaLabel={`Delete ${item.name}`}
                            confirm={{ title: "Delete this technology?", body: <><strong>{item.name}</strong> will be removed from the website.</> }}
                          >
                            Delete
                          </ActionButton>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Table>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
