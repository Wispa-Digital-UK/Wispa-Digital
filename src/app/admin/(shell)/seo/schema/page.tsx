import { Braces, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton, FlagToggle } from "@/components/admin/row-actions";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card, CardHeader } from "@/components/ui/card";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { schemaTypes } from "@/config/options";
import { schemaTargetLabel } from "@/lib/schema-targets";
import { requirePermission } from "@/lib/session";
import { listSchemas } from "@/services/seo-schemas";
import { deleteSchemaAction, setSchemaEnabledAction } from "./actions";
import { LocalTime } from "@/components/ui/LocalTime";

export const metadata: Metadata = { title: "Structured data" };

const typeLabel = (type: string) => schemaTypes.find((option) => option.value === type)?.label ?? type;

export default async function SchemasPage() {
  const actor = await requirePermission("seo:view");
  const schemas = await listSchemas(actor);
  const addButton = (
    <LinkButton href="/admin/seo/schema/new" size="sm">
      <Plus aria-hidden="true" /> Add structured data
    </LinkButton>
  );

  return (
    <div className="grid gap-6">
      <Card className="motion-safe:animate-rise">
        <CardHeader
          title="Structured data"
          description="JSON-LD that tells Google who you are and what a page holds, for richer results. Blog posts get Article data automatically."
          actions={addButton}
        />
        {schemas.length === 0 ? (
          <EmptyState
            title="No structured data yet"
            description="Start with an Organization on every page: name, logo, contact details and social profiles."
            action={addButton}
          />
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Name</TH>
                <TH>Type</TH>
                <TH>Appears on</TH>
                <TH>Live</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <tbody>
              {schemas.map((schema) => (
                <TR key={schema.id}>
                  <TD>
                    <Link href={`/admin/seo/schema/${schema.id}`} className="font-medium text-ink-950 hover:text-accent-700">
                      {schema.name}
                    </Link>
                    <span className="block text-xs text-ink-500">Updated <LocalTime value={schema.updatedAt} format="date" /></span>
                  </TD>
                  <TD>
                    <Badge tone="accent">{typeLabel(schema.type)}</Badge>
                  </TD>
                  <TD className="text-ink-700">{schemaTargetLabel(schema.target)}</TD>
                  <TD>
                    <FlagToggle checked={schema.isEnabled} label={`Live: ${schema.name}`} action={setSchemaEnabledAction.bind(null, schema.id)} />
                  </TD>
                  <TD>
                    <div className="flex justify-end gap-2">
                      <LinkButton href={`/admin/seo/schema/${schema.id}`} variant="secondary" size="sm">
                        Edit
                      </LinkButton>
                      <ActionButton
                        action={deleteSchemaAction.bind(null, schema.id)}
                        variant="ghost"
                        ariaLabel={`Delete ${schema.name}`}
                        confirm={{ title: "Delete this structured data?", body: <><strong>{schema.name}</strong> will be removed from the site&apos;s pages.</> }}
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
      <p className="flex items-start gap-2 px-1 text-xs text-ink-500">
        <Braces className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Every page also carries a WebSite entry with the site&apos;s name and address. Google only uses structured data that matches what visitors can see on the page.
      </p>
    </div>
  );
}
