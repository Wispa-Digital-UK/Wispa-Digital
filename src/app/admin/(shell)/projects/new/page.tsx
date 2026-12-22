import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ProjectForm } from "@/components/forms/ProjectForm";
import { requirePermission } from "@/lib/session";
import { singleParams } from "@/lib/url";
import { idSchema } from "@/lib/validations/common";
import { listClientOptions } from "@/services/clients";
import { createProjectAction } from "../actions";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage({ searchParams }: PageProps<"/admin/projects/new">) {
  const actor = await requirePermission("projects:create");
  const { client } = singleParams(await searchParams);
  const clients = await listClientOptions(actor);
  const defaultClientId = idSchema.safeParse(client).success && clients.some((option) => option.id === client) ? client : undefined;

  return (
    <>
      <AdminPageHeader
        title="New project"
        description="It opens a workspace for the work: tasks, milestones, files, meetings and the client's conversations."
        back={{ href: "/admin/projects", label: "Projects" }}
      />
      <ProjectForm action={createProjectAction} clients={clients} defaultClientId={defaultClientId} />
    </>
  );
}
