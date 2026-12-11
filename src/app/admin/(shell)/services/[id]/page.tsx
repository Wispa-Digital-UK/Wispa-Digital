import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CreatedNotice } from "@/components/admin/CreatedNotice";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { ServiceForm } from "@/components/forms/ServiceForm";
import { LinkButton } from "@/components/ui/LinkButton";
import { servicePath } from "@/lib/content-paths";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getService } from "@/services/service-catalog";
import { updateServiceAction } from "../actions";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditServicePage({ params, searchParams }: PageProps<"/admin/services/[id]">) {
  const actor = await requirePermission("content:write");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const service = await getService(actor, id);
  if (!service) notFound();

  return (
    <>
      <AdminPageHeader
        title={service.title}
        description={<StatusBadge status={service.isPublished ? "published" : "draft"} />}
        back={{ href: "/admin/services", label: "Services" }}
        actions={
          service.isPublished ? (
            <LinkButton href={servicePath(service.slug)} target="_blank" variant="secondary">
              <ExternalLink aria-hidden="true" /> View on site
            </LinkButton>
          ) : null
        }
      />
      <CreatedNotice show={query.saved === "created"} label="Service" />
      <ServiceForm action={updateServiceAction.bind(null, service.id)} initial={service} />
    </>
  );
}
