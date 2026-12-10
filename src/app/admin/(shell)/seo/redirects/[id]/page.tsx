import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RedirectForm } from "@/components/admin/seo/RedirectForm";
import { SubPageHeader } from "@/components/admin/SubPageHeader";
import { Card } from "@/components/ui/card";
import { requirePermission } from "@/lib/session";
import { plural } from "@/lib/text";
import { formatDateTime } from "@/lib/utils";
import { idSchema } from "@/lib/validations/common";
import { getRedirect } from "@/services/seo-redirects";
import { updateRedirectAction } from "../actions";

export const metadata: Metadata = { title: "Edit redirect" };

export default async function EditRedirectPage({ params }: PageProps<"/admin/seo/redirects/[id]">) {
  const actor = await requirePermission("seo:manage");
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const item = await getRedirect(actor, id);
  if (!item) notFound();

  return (
    <>
      <SubPageHeader
        title={item.sourcePath}
        back={{ href: "/admin/seo/redirects", label: "Redirects" }}
        description={`${plural(item.hits, "visit")}${item.lastHitAt ? `, the last on ${formatDateTime(item.lastHitAt)}` : ""}. Added ${formatDateTime(item.createdAt)}.`}
      />
      <Card className="p-5">
        <RedirectForm action={updateRedirectAction.bind(null, item.id)} initial={item} submitLabel="Save redirect" layout="inline" />
      </Card>
    </>
  );
}
