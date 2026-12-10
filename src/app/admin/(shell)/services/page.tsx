import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActionButton, FlagToggle, MoveButtons } from "@/components/admin/row-actions";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requirePermission } from "@/lib/session";
import { formatDate } from "@/lib/utils";
import { listServices } from "@/services/service-catalog";
import { deleteServiceAction, moveServiceAction, setServicePublishedAction } from "./actions";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesAdminPage() {
  const actor = await requirePermission("content:write");
  const services = await listServices(actor);

  return (
    <>
      <AdminPageHeader
        title="Services"
        description="Shown on the home page, the services list and each service's own page. Order here is the order on the site."
        actions={
          <LinkButton href="/admin/services/new">
            <Plus aria-hidden="true" /> New service
          </LinkButton>
        }
      />
      <Card>
        {services.length === 0 ? (
          <EmptyState title="No services yet" description="Add the services Wispa offers." action={<LinkButton href="/admin/services/new">Add a service</LinkButton>} />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH className="w-20">Order</TH>
                <TH>Service</TH>
                <TH>Published</TH>
                <TH>Updated</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {services.map((service, index) => (
                <TR key={service.id}>
                  <TD>
                    <MoveButtons
                      label={service.title}
                      action={moveServiceAction.bind(null, service.id)}
                      isFirst={index === 0}
                      isLast={index === services.length - 1}
                    />
                  </TD>
                  <TD>
                    <Link href={`/admin/services/${service.id}`} className="font-medium text-ink-950 hover:text-accent-700">
                      {service.title}
                    </Link>
                    <p className="font-mono text-xs text-ink-500">/services/{service.slug}</p>
                  </TD>
                  <TD>
                    <FlagToggle
                      checked={service.isPublished}
                      label={`Published: ${service.title}`}
                      action={setServicePublishedAction.bind(null, service.id)}
                    />
                  </TD>
                  <TD className="text-ink-500">{formatDate(service.updatedAt)}</TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/services/${service.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <ActionButton
                        action={deleteServiceAction.bind(null, service.id)}
                        variant="ghost"
                        ariaLabel={`Delete ${service.title}`}
                        confirm={{
                          title: "Delete this service?",
                          body: (
                            <>
                              <strong>{service.title}</strong> will be removed from the website. Enquiries that mention it keep their text.
                            </>
                          ),
                        }}
                      >
                        Delete
                      </ActionButton>
                    </div>
                  </TD>
                </TR>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
