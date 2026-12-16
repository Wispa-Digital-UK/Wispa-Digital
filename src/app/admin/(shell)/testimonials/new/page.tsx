import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TestimonialForm } from "@/components/forms/TestimonialForm";
import { requirePermission } from "@/lib/session";
import { listCaseStudyOptions } from "@/services/case-studies";
import { createTestimonialAction } from "../actions";

export const metadata: Metadata = { title: "Add testimonial" };

export default async function NewTestimonialPage() {
  const actor = await requirePermission("content:create");
  const caseStudies = await listCaseStudyOptions(actor);
  return (
    <>
      <AdminPageHeader title="Add testimonial" back={{ href: "/admin/testimonials", label: "Testimonials" }} />
      <TestimonialForm action={createTestimonialAction} caseStudies={caseStudies} />
    </>
  );
}
