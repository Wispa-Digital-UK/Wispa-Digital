import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ActionButton } from "@/components/admin/row-actions";
import { PageContentForm } from "@/components/forms/PageContentForm";
import { LinkButton } from "@/components/ui/Button";
import { isPageKey, pages } from "@/config/pages";
import { requireAdmin } from "@/lib/session";
import { getPageContentForEdit } from "@/services/page-content";
import { resetPageContentAction, updatePageContentAction } from "../actions";

export const metadata: Metadata = { title: "Edit page" };

export default async function EditPageContentPage({ params, searchParams }: PageProps<"/admin/pages/[key]">) {
  const actor = await requireAdmin();
  const [{ key }, query] = await Promise.all([params, searchParams]);
  if (!isPageKey(key)) notFound();
  const page = pages[key];
  const content = await getPageContentForEdit(actor, key);

  return (
    <>
      <AdminPageHeader
        title={`${page.title} page`}
        description={page.description}
        back={{ href: "/admin/pages", label: "Pages" }}
        actions={
          <>
            <LinkButton href={page.path} target="_blank" variant="secondary">
              <ExternalLink aria-hidden="true" /> View page
            </LinkButton>
            <ActionButton
              action={resetPageContentAction.bind(null, key)}
              variant="ghost"
              size="md"
              confirm={{
                title: "Reset to default copy?",
                body: "All edits to this page's copy will be discarded and the built-in default text restored.",
                confirmLabel: "Reset page",
              }}
            >
              Reset to defaults
            </ActionButton>
          </>
        }
      />
      <PageContentForm
        key={typeof query.reset === "string" ? query.reset : "edit"}
        action={updatePageContentAction.bind(null, key)}
        groups={page.groups}
        initial={content as unknown as Record<string, Record<string, unknown>>}
      />
    </>
  );
}
