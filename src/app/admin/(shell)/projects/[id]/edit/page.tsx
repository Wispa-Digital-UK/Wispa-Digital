import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ProjectForm } from "@/components/forms/ProjectForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getProject } from "@/services/projects";
import { updateProjectAction } from "../../actions";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]/edit">) {
  const actor = await requirePermission("projects:edit");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const project = await getProject(actor, id);
  if (!project) notFound();

  return (
    <>
      <AdminPageHeader title={`Edit ${project.name}`} description={project.clientName} back={{ href: `/admin/projects/${id}`, label: project.name }} />
      <ProjectForm action={updateProjectAction.bind(null, id)} initial={project} clients={[]} />
    </>
  );
}
