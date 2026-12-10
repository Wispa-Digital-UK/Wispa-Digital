import { isRecord } from "@/lib/utils";
import type { JsonLdSite } from "@/types/seo";
import type {
  FaqPageFields,
  LocalBusinessFields,
  OrganizationFields,
  PostalAddressFields,
  SchemaData,
  SchemaType,
  ServiceFields,
} from "@/types/models/seo";

const blankAddress = (): PostalAddressFields => ({ streetAddress: "", addressLocality: "", addressRegion: "", postalCode: "", addressCountry: "" });

const blankOrganization = (): OrganizationFields => ({
  name: "",
  url: "",
  logo: null,
  description: "",
  email: "",
  telephone: "",
  sameAs: [],
  address: blankAddress(),
});

/** An empty form for each structured-data type. */
export function blankSchemaData(type: SchemaType): SchemaData {
  switch (type) {
    case "Organization":
      return { type, data: blankOrganization() };
    case "LocalBusiness":
      return {
        type,
        data: { ...blankOrganization(), businessType: "ProfessionalService", priceRange: "", latitude: "", longitude: "", openingHours: [] },
      };
    case "FAQPage":
      return { type, data: { questions: [{ question: "", answer: "" }] } };
    case "Service":
      return { type, data: { name: "", serviceType: "", description: "", areaServed: "", url: "" } };
  }
}

/** Stored form data over the blank form, so a field added later (or a bad value) reads as empty. */
export function readSchemaData(type: SchemaType, stored: unknown): SchemaData {
  const blank = blankSchemaData(type);
  if (!isRecord(stored)) return blank;
  const data: Record<string, unknown> = { ...blank.data };
  for (const [key, value] of Object.entries(blank.data)) {
    const saved = stored[key];
    if (key === "address" && isRecord(saved)) data.address = { ...(value as PostalAddressFields), ...saved };
    else if (saved !== undefined && typeof saved === typeof value) data[key] = saved;
  }
  return { type, data } as unknown as SchemaData;
}

/** Drops empty strings, empty lists and objects left with only an @type, so the output has no blank properties. */
function compact(value: unknown): unknown {
  if (Array.isArray(value)) {
    const items = value.map(compact).filter((item) => item !== undefined);
    return items.length ? items : undefined;
  }
  if (isRecord(value)) {
    const entries = Object.entries(value)
      .map(([key, item]) => [key, compact(item)] as const)
      .filter(([, item]) => item !== undefined);
    return entries.some(([key]) => !key.startsWith("@")) ? Object.fromEntries(entries) : undefined;
  }
  if (typeof value === "string") return value.trim() ? value.trim() : undefined;
  return value ?? undefined;
}

const postalAddress = (address: PostalAddressFields) => ({ "@type": "PostalAddress", ...address });

function organization(type: string, data: OrganizationFields, site: JsonLdSite) {
  return {
    "@type": type,
    name: data.name || site.name,
    url: data.url || site.url,
    description: data.description,
    email: data.email,
    telephone: data.telephone,
    sameAs: data.sameAs,
    address: postalAddress(data.address),
  };
}

function localBusiness(data: LocalBusinessFields, site: JsonLdSite) {
  const latitude = Number.parseFloat(data.latitude);
  const longitude = Number.parseFloat(data.longitude);
  return {
    ...organization(data.businessType || "LocalBusiness", data, site),
    image: data.logo?.src,
    priceRange: data.priceRange,
    openingHours: data.openingHours,
    geo: Number.isFinite(latitude) && Number.isFinite(longitude) ? { "@type": "GeoCoordinates", latitude, longitude } : undefined,
  };
}

const faqPage = (data: FaqPageFields) => ({
  "@type": "FAQPage",
  mainEntity: data.questions
    .filter((item) => item.question.trim() && item.answer.trim())
    .map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
});

const service = (data: ServiceFields, site: JsonLdSite) => ({
  "@type": "Service",
  name: data.name,
  serviceType: data.serviceType,
  description: data.description,
  areaServed: data.areaServed,
  url: data.url,
  provider: { "@type": "Organization", name: site.name, url: site.url },
});

/** schema.org JSON-LD for one structured-data entry. */
export function schemaJsonLd(schema: SchemaData, site: JsonLdSite): Record<string, unknown> {
  const body = (() => {
    switch (schema.type) {
      case "Organization":
        return { ...organization("Organization", schema.data, site), logo: schema.data.logo?.src };
      case "LocalBusiness":
        return localBusiness(schema.data, site);
      case "FAQPage":
        return faqPage(schema.data);
      case "Service":
        return service(schema.data, site);
    }
  })();
  return { "@context": "https://schema.org", ...(compact(body) as Record<string, unknown>) };
}

/** The WebSite entry every page carries: the site's name and address. */
export const websiteJsonLd = (site: JsonLdSite) => ({ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url });

/** JSON for a <script type="application/ld+json">: `<` is escaped so content can't close the tag. */
export const serializeJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
