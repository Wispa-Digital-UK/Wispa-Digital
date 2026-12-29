"use client";

import { Braces } from "lucide-react";
import { useState } from "react";
import { AdminForm } from "@/components/admin/AdminForm";
import { FormSection } from "@/components/admin/FormSection";
import { SelectField, SwitchField, TextField } from "@/components/admin/fields";
import { FaqSchemaFields } from "@/components/admin/seo/schema/FaqSchemaFields";
import { JsonLdPreview } from "@/components/admin/seo/schema/JsonLdPreview";
import { LocalBusinessSchemaFields } from "@/components/admin/seo/schema/LocalBusinessSchemaFields";
import { OrganizationSchemaFields } from "@/components/admin/seo/schema/OrganizationSchemaFields";
import { ServiceSchemaFields } from "@/components/admin/seo/schema/ServiceSchemaFields";
import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import { schemaTypes } from "@/config/options";
import { blankSchemaData } from "@/lib/json-ld";
import { flushCardClasses } from "@/lib/ui-classes";
import type { SchemaFormProps } from "@/types/admin";
import type { SchemaData, SchemaType } from "@/types/models/seo";

const PATH = "schema.data";

const TYPE_HELP: Record<SchemaType, string> = {
  Organization: "Who runs the site. Put it on the whole site, once.",
  LocalBusiness: "A business with an address and opening hours. Use instead of Organization if visitors can come to you.",
  FAQPage: "Questions answered on a page. Only add ones that are visible on that page.",
  Service: "One service you offer, attached to the page that describes it.",
};

/** Blank list lines are for typing; the saved entry keeps only filled ones. */
function forSaving(schema: SchemaData): SchemaData {
  const lines = (items: string[]) => items.map((item) => item.trim()).filter(Boolean);
  switch (schema.type) {
    case "Organization":
      return { ...schema, data: { ...schema.data, sameAs: lines(schema.data.sameAs) } };
    case "LocalBusiness":
      return { ...schema, data: { ...schema.data, sameAs: lines(schema.data.sameAs), openingHours: lines(schema.data.openingHours) } };
    default:
      return schema;
  }
}

/** One structured-data entry: where it appears, its type's fields, and the JSON-LD it produces. */
export function SchemaForm({ action, initial, targets, site }: SchemaFormProps) {
  const [schema, setSchema] = useState<SchemaData>(() => (initial ? { type: initial.type, data: initial.data } as SchemaData : blankSchemaData("Organization")));
  const saved = forSaving(schema);

  const fields = (() => {
    switch (schema.type) {
      case "Organization":
        return <OrganizationSchemaFields value={schema.data} onChange={(data) => setSchema({ type: "Organization", data })} path={PATH} />;
      case "LocalBusiness":
        return <LocalBusinessSchemaFields value={schema.data} onChange={(data) => setSchema({ type: "LocalBusiness", data })} path={PATH} />;
      case "FAQPage":
        return <FaqSchemaFields value={schema.data} onChange={(data) => setSchema({ type: "FAQPage", data })} path={PATH} />;
      case "Service":
        return <ServiceSchemaFields value={schema.data} onChange={(data) => setSchema({ type: "Service", data })} path={PATH} />;
    }
  })();

  return (
    <AdminForm action={action} submitLabel={initial ? "Save structured data" : "Create structured data"}>
      <input type="hidden" name="schema" value={JSON.stringify(saved)} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
        <div className="grid min-w-0 content-start gap-6">
          <FormSection title="Entry" description="A name for this list, where the data is printed, and whether it's on.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField name="name" label="Name" required maxLength={120} defaultValue={initial?.name} placeholder="Company details" />
              <SelectField name="target" label="Appears on" required options={targets} defaultValue={initial?.target ?? "site"} />
            </div>
            {initial ? null : (
              <FormField label="Type" htmlFor="schema-type" hint="Changing it clears the fields below.">
                <Select
                  id="schema-type"
                  aria-describedby="schema-type-desc"
                  value={schema.type}
                  onChange={(event) => setSchema(blankSchemaData(event.target.value as SchemaType))}
                >
                  {schemaTypes.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </FormField>
            )}
            <SwitchField name="isEnabled" label="Live" description="Off keeps the entry here without printing it on the site." defaultChecked={initial?.isEnabled ?? true} />
          </FormSection>
          <FormSection title={schemaTypes.find((option) => option.value === schema.type)?.label ?? schema.type} description={TYPE_HELP[schema.type]}>
            {fields}
          </FormSection>
        </div>
        <aside className="min-w-0 xl:sticky xl:top-24 xl:self-start">
          <section aria-labelledby="schema-output" className={flushCardClasses}>
            <h2 id="schema-output" className="flex items-center gap-2 border-b border-line px-5 py-4 text-sm font-semibold text-ink-950">
              <Braces className="size-4 text-accent-600" aria-hidden="true" /> JSON-LD output
            </h2>
            <JsonLdPreview schema={saved} site={site} />
          </section>
        </aside>
      </div>
    </AdminForm>
  );
}
