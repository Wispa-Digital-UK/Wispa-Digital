"use client";

import { SchemaInput } from "@/components/admin/seo/schema/SchemaInput";
import type { SchemaFieldsProps } from "@/types/admin";
import type { ServiceFields } from "@/types/models/seo";

/** One service the business offers; the provider is filled in from the site. */
export function ServiceSchemaFields({ value, onChange, path }: SchemaFieldsProps<ServiceFields>) {
  const text = (key: keyof ServiceFields) => ({
    path: `${path}.${key}`,
    value: value[key],
    onChange: (next: string) => onChange({ ...value, [key]: next }),
  });
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SchemaInput {...text("name")} label="Service name" required maxLength={120} placeholder="Web design" />
        <SchemaInput {...text("serviceType")} label="Category" maxLength={120} placeholder="Website development" />
        <SchemaInput {...text("areaServed")} label="Area served" maxLength={120} placeholder="United Kingdom" />
        <SchemaInput {...text("url")} label="Page" maxLength={300} placeholder="/services" hint="Where the service is described." />
      </div>
      <SchemaInput {...text("description")} label="Description" rows={3} maxLength={500} />
    </div>
  );
}
