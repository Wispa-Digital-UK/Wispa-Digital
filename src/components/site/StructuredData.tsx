import { schemaJsonLd, serializeJsonLd, websiteJsonLd } from "@/lib/json-ld";
import { getJsonLdSite, getPublishedSchemas } from "@/services/seo-schemas";
import type { StructuredDataProps } from "@/types/site";

/** JSON-LD from the SEO Hub, printed into the HTML. Every read is cached, so a static page stays static. */
export async function StructuredData({ target }: StructuredDataProps) {
  const [site, schemas] = await Promise.all([getJsonLdSite(), getPublishedSchemas()]);
  const entries = [
    ...(target === "site" ? [websiteJsonLd(site)] : []),
    ...schemas.filter((schema) => schema.target === target).map((schema) => schemaJsonLd(schema, site)),
  ];
  if (!entries.length) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(entries.length === 1 ? entries[0] : entries) }} />;
}
