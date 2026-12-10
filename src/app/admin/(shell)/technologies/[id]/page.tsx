import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TechnologyForm } from "@/components/forms/TechnologyForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getTechnology } from "@/services/technologies";
import { updateTechnologyAction } from "../actions";

export const metadata: Metadata = { title: "Edit technology" };

export default async function EditTechnologyPage({ params }: PageProps<"/admin/technologies/[id]">) {
  const actor = await requirePermission("content:write");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const item = await getTechnology(actor, id);
  if (!item) notFound();

  return (
    <>
      <AdminPageHeader title={item.name} back={{ href: "/admin/technologies", label: "Technologies" }} />
      <TechnologyForm action={updateTechnologyAction.bind(null, item.id)} initial={item} />
    </>
  );
}
