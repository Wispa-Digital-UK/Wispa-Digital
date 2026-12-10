"use client";

import { AddressSchemaFields } from "@/components/admin/seo/schema/AddressSchemaFields";
import { SchemaInput } from "@/components/admin/seo/schema/SchemaInput";
import { ImagePicker } from "@/components/admin/ImagePicker";
import { FormField } from "@/components/ui/FormField";
import { useAnyError } from "@/hooks/useAnyError";
import { fieldId } from "@/lib/form-fields";
import type { SchemaFieldsProps } from "@/types/admin";
import type { OrganizationFields } from "@/types/models/seo";

/** Who the business is: name, logo, contact details, profiles and address. Shared by Organization and Local business. */
export function OrganizationSchemaFields<T extends OrganizationFields>({ value, onChange, path }: SchemaFieldsProps<T>) {
  const logoError = useAnyError(`${path}.logo`);
  const text = (key: "name" | "url" | "description" | "email" | "telephone") => ({
    path: `${path}.${key}`,
    value: value[key],
    onChange: (next: string) => onChange({ ...value, [key]: next }),
  });

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SchemaInput {...text("name")} label="Name" required maxLength={120} placeholder="Wispa Digital" />
        <SchemaInput {...text("url")} label="Website" type="url" maxLength={300} placeholder="https://www.wispadigital.com" hint="Blank uses the site's address." />
        <SchemaInput {...text("email")} label="Email" type="email" maxLength={200} />
        <SchemaInput {...text("telephone")} label="Phone" type="tel" maxLength={40} placeholder="+44 20 1234 5678" />
      </div>
      <SchemaInput {...text("description")} label="Description" rows={3} maxLength={500} />
      <FormField label="Logo" htmlFor={fieldId(`${path}.logo`)} error={logoError} hint="Square or wide, at least 112 px. Google may show it in results.">
        <ImagePicker id={fieldId(`${path}.logo`)} value={value.logo} onChange={(logo) => onChange({ ...value, logo })} invalid={Boolean(logoError)} />
      </FormField>
      <SchemaInput
        path={`${path}.sameAs`}
        label="Social profiles"
        rows={3}
        value={value.sameAs.join("\n")}
        onChange={(next) => onChange({ ...value, sameAs: next.split("\n") })}
        placeholder={"https://www.linkedin.com/company/…\nhttps://x.com/…"}
        hint="One full URL per line. Helps Google link the profiles to the business."
      />
      <AddressSchemaFields value={value.address} onChange={(address) => onChange({ ...value, address })} path={`${path}.address`} />
    </div>
  );
}
