import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { JobOpeningForm } from "@/components/forms/JobOpeningForm";
import { requireAdmin } from "@/lib/session";
import { createJobAction } from "../actions";

export const metadata: Metadata = { title: "New job opening" };

export default async function NewJobPage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader title="New job opening" back={{ href: "/admin/careers", label: "Job openings" }} />
      <JobOpeningForm action={createJobAction} />
    </>
  );
}
