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
import { truncate } from "@/lib/utils";
import { listTestimonials } from "@/services/testimonials";
import { deleteTestimonialAction, moveTestimonialAction, setTestimonialPublishedAction } from "./actions";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsAdminPage() {
  const actor = await requirePermission("content:write");
  const items = await listTestimonials(actor);

  return (
    <>
      <AdminPageHeader
        title="Testimonials"
        description="Client quotes for the home page and linked case studies."
        actions={
          <LinkButton href="/admin/testimonials/new">
            <Plus aria-hidden="true" /> Add testimonial
          </LinkButton>
        }
      />
      <Card>
        {items.length === 0 ? (
          <EmptyState title="No testimonials yet" action={<LinkButton href="/admin/testimonials/new">Add a testimonial</LinkButton>} />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH className="w-20">Order</TH>
                <TH>Quote</TH>
                <TH>Published</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {items.map((item, index) => (
                <TR key={item.id}>
                  <TD>
                    <MoveButtons label={`testimonial from ${item.authorName}`} action={moveTestimonialAction.bind(null, item.id)} isFirst={index === 0} isLast={index === items.length - 1} />
                  </TD>
                  <TD className="max-w-xl">
                    <Link href={`/admin/testimonials/${item.id}`} className="text-ink-900 hover:text-accent-700">
                      “{truncate(item.quote, 120)}”
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {item.authorName}
                      {item.company ? `, ${item.company}` : ""}
                    </p>
                  </TD>
                  <TD>
                    <FlagToggle checked={item.isPublished} label={`Published: testimonial from ${item.authorName}`} action={setTestimonialPublishedAction.bind(null, item.id)} />
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/testimonials/${item.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <ActionButton
                        action={deleteTestimonialAction.bind(null, item.id)}
                        variant="ghost"
                        ariaLabel={`Delete testimonial from ${item.authorName}`}
                        confirm={{ title: "Delete this testimonial?", body: <>The quote from <strong>{item.authorName}</strong> will be removed from the website.</> }}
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
