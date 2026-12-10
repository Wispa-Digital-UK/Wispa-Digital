import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TestimonialForm } from "@/components/forms/TestimonialForm";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { listCaseStudyOptions } from "@/services/case-studies";
import { getTestimonial } from "@/services/testimonials";
import { updateTestimonialAction } from "../actions";

export const metadata: Metadata = { title: "Edit testimonial" };

export default async function EditTestimonialPage({ params }: PageProps<"/admin/testimonials/[id]">) {
  const actor = await requirePermission("content:write");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [item, caseStudies] = await Promise.all([getTestimonial(actor, id), listCaseStudyOptions(actor)]);
  if (!item) notFound();

  return (
    <>
      <AdminPageHeader title={`Testimonial from ${item.authorName}`} back={{ href: "/admin/testimonials", label: "Testimonials" }} />
      <TestimonialForm action={updateTestimonialAction.bind(null, item.id)} initial={item} caseStudies={caseStudies} />
    </>
  );
}
