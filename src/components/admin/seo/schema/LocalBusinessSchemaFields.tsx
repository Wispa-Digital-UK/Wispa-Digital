"use client";

import { OrganizationSchemaFields } from "@/components/admin/seo/schema/OrganizationSchemaFields";
import { SchemaInput } from "@/components/admin/seo/schema/SchemaInput";
import { FormField } from "@/components/ui/FormField";
import { Select } from "@/components/ui/Select";
import { businessTypes } from "@/config/options";
import { useFieldError } from "@/hooks/useFieldError";
import { fieldA11y, fieldId } from "@/lib/form-fields";
import type { SchemaFieldsProps } from "@/types/admin";
import type { LocalBusinessFields } from "@/types/models/seo";

/** A business with a place: everything an Organization has, plus its kind, location and opening hours. */
export function LocalBusinessSchemaFields({ value, onChange, path }: SchemaFieldsProps<LocalBusinessFields>) {
  const typeId = fieldId(`${path}.businessType`);
  const typeError = useFieldError(`${path}.businessType`);
  const text = (key: "priceRange" | "latitude" | "longitude") => ({
    path: `${path}.${key}`,
    value: value[key],
    onChange: (next: string) => onChange({ ...value, [key]: next }),
  });

  return (
    <div className="grid gap-5">
      <FormField label="Kind of business" htmlFor={typeId} error={typeError}>
        <Select {...fieldA11y(typeId, typeError, undefined)} value={value.businessType} onChange={(event) => onChange({ ...value, businessType: event.target.value })}>
          {businessTypes.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FormField>
      <OrganizationSchemaFields value={value} onChange={onChange} path={path} />
      <div className="grid gap-4 sm:grid-cols-3">
        <SchemaInput {...text("latitude")} label="Latitude" maxLength={20} placeholder="51.5072" />
        <SchemaInput {...text("longitude")} label="Longitude" maxLength={20} placeholder="-0.1276" />
        <SchemaInput {...text("priceRange")} label="Price range" maxLength={20} placeholder="££" />
      </div>
      <SchemaInput
        path={`${path}.openingHours`}
        label="Opening hours"
        rows={3}
        value={value.openingHours.join("\n")}
        onChange={(next) => onChange({ ...value, openingHours: next.split("\n") })}
        placeholder={"Mo-Fr 09:00-17:30"}
        hint="One line per range, in schema.org form: days then 24-hour times."
      />
    </div>
  );
}
