import type { Metadata } from "next";
import { SchemaForm } from "@/components/admin/seo/schema/SchemaForm";
import { SubPageHeader } from "@/components/admin/SubPageHeader";
import { schemaTargetOptions } from "@/lib/schema-targets";
import { requirePermission } from "@/lib/session";
import { getJsonLdSite } from "@/services/seo-schemas";
import { createSchemaAction } from "../actions";

export const metadata: Metadata = { title: "New structured data" };

export default async function NewSchemaPage() {
  await requirePermission("seo:manage");
  const site = await getJsonLdSite();
  return (
    <>
      <SubPageHeader title="New structured data" back={{ href: "/admin/seo/schema", label: "Structured data" }} />
      <SchemaForm action={createSchemaAction} initial={null} targets={schemaTargetOptions()} site={site} />
    </>
  );
}
