import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TechnologyForm } from "@/components/forms/simple-forms";
import { requireAdmin } from "@/lib/session";
import { createTechnologyAction } from "../actions";

export const metadata: Metadata = { title: "Add technology" };

export default async function NewTechnologyPage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader title="Add technology" back={{ href: "/admin/technologies", label: "Technologies" }} />
      <TechnologyForm action={createTechnologyAction} />
    </>
  );
}
