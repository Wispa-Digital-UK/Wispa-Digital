"use client";

import { SchemaInput } from "@/components/admin/seo/schema/SchemaInput";
import type { SchemaFieldsProps } from "@/types/admin";
import type { PostalAddressFields } from "@/types/models/seo";

/** A postal address: what Google shows for the business's location. */
export function AddressSchemaFields({ value, onChange, path }: SchemaFieldsProps<PostalAddressFields>) {
  const field = (key: keyof PostalAddressFields) => ({
    path: `${path}.${key}`,
    value: value[key],
    onChange: (next: string) => onChange({ ...value, [key]: next }),
  });
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-[13px] font-semibold text-ink-950">Address</legend>
      <SchemaInput {...field("streetAddress")} label="Street" maxLength={200} />
      <SchemaInput {...field("addressLocality")} label="Town or city" maxLength={100} />
      <SchemaInput {...field("addressRegion")} label="County or region" maxLength={100} />
      <SchemaInput {...field("postalCode")} label="Postcode" maxLength={20} />
      <SchemaInput {...field("addressCountry")} label="Country" maxLength={60} placeholder="GB" hint="A two-letter code like GB works best." />
    </fieldset>
  );
}
