import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { CaseStudyForm } from "@/components/forms/CaseStudyForm";
import { requirePermission } from "@/lib/session";
import { createCaseStudyAction } from "../actions";

export const metadata: Metadata = { title: "New case study" };

export default async function NewCaseStudyPage() {
  await requirePermission("content:create");
  return (
    <>
      <AdminPageHeader title="New case study" back={{ href: "/admin/work", label: "Case studies" }} />
      <CaseStudyForm action={createCaseStudyAction} />
    </>
  );
}
