import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreatedNotice } from "@/components/admin/CreatedNotice";
import { SchemaForm } from "@/components/admin/seo/schema/SchemaForm";
import { SubPageHeader } from "@/components/admin/SubPageHeader";
import { schemaTypes } from "@/config/options";
import { schemaTargetLabel, schemaTargetOptions } from "@/lib/schema-targets";
import { requirePermission } from "@/lib/session";
import { idSchema } from "@/lib/validations/common";
import { getJsonLdSite, getSchema } from "@/services/seo-schemas";
import { updateSchemaAction } from "../actions";

export const metadata: Metadata = { title: "Edit structured data" };

export default async function EditSchemaPage({ params, searchParams }: PageProps<"/admin/seo/schema/[id]">) {
  const actor = await requirePermission("seo:manage");
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!idSchema.safeParse(id).success) notFound();
  const [schema, site] = await Promise.all([getSchema(actor, id), getJsonLdSite()]);
  if (!schema) notFound();
  const typeLabel = schemaTypes.find((option) => option.value === schema.type)?.label ?? schema.type;

  return (
    <>
      <SubPageHeader
        title={schema.name}
        back={{ href: "/admin/seo/schema", label: "Structured data" }}
        description={`${typeLabel} · ${schemaTargetLabel(schema.target)}`}
      />
      <CreatedNotice show={query.saved === "created"} label="Structured data" />
      <SchemaForm action={updateSchemaAction.bind(null, schema.id)} initial={schema} targets={schemaTargetOptions()} site={site} />
    </>
  );
}
