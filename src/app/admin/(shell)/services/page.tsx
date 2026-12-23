import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { DataTable, DeleteAction, EditAction, RecordCell, TableActions, ViewAction } from "@/components/admin/data-table";
import { ServiceDetails } from "@/components/admin/details";
import { FlagToggle } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { visibilityStats } from "@/lib/admin-stats";
import { requirePermission } from "@/lib/session";
import { listServices } from "@/services/service-catalog";
import { deleteServiceAction, moveServiceAction, setServicePublishedAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesAdminPage() {
  const actor = await requirePermission("content:view");
  const services = await listServices(actor);

  return (
    <>
      <AdminPageHeader
        title="Services"
        stats={visibilityStats(services)}
        description="Shown on the home page, the services list and each service's own page. Order here is the order on the site."
        actions={
          <LinkButton href="/admin/services/new">
            <Plus aria-hidden="true" /> New service
          </LinkButton>
        }
      />
      <Card className="overflow-hidden">
        <DataTable
          caption="Services"
          title="Services"
          rows={services}
          rowKey={(service) => service.id}
          searchText={(service) => `${service.title} ${service.slug}`}
          reorder={(service) => ({ label: service.title, action: moveServiceAction.bind(null, service.id) })}
          empty={<EmptyState title="No services yet" description="Add the services Wispa offers." action={<LinkButton href="/admin/services/new">Add a service</LinkButton>} />}
          columns={[
            {
              key: "service",
              header: "Service",
              sortValue: (service) => service.title,
              cell: (service) => (
                <RecordCell
                  title={service.title}
                  href={`/admin/services/${service.id}`}
                  subtitle={`/services/${service.slug}`}
                  mono
                  image={service.cover?.src}
                  fallback={service.title.charAt(0).toUpperCase()}
                />
              ),
            },
            {
              key: "published",
              header: "Published",
              sortValue: (service) => (service.isPublished ? 1 : 0),
              cell: (service) => (
                <FlagToggle checked={service.isPublished} label={`Published: ${service.title}`} action={setServicePublishedAction.bind(null, service.id)} />
              ),
            },
            {
              key: "updated",
              header: "Updated",
              hideBelow: "md",
              cellClassName: "whitespace-nowrap text-ink-500",
              sortValue: (service) => service.updatedAt,
              cell: (service) => <LocalTime value={service.updatedAt} format="date" />,
            },
          ]}
          actions={(service) => (
            <TableActions label={service.title}>
              <ViewAction label={service.title} title={service.title} description="Service details" editHref={`/admin/services/${service.id}`}>
                <ServiceDetails service={service} />
              </ViewAction>
              <EditAction href={`/admin/services/${service.id}`} label={service.title} />
              <DeleteAction
                action={deleteServiceAction.bind(null, service.id)}
                label={service.title}
                title="Delete this service?"
                body={
                  <>
                    <strong>{service.title}</strong> will be removed from the website. Enquiries that mention it keep their text.
                  </>
                }
              />
            </TableActions>
          )}
        />
      </Card>
    </>
  );
}
