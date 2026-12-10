import type { schemaTypes } from "@/config/options";
import type { ImageRef } from "@/types/content";

// --- Redirects -----------------------------------------------------------------

export type RedirectStatus = 307 | 308;

export interface RedirectRow {
  id: string;
  source_path: string;
  destination: string;
  status_code: RedirectStatus;
  is_enabled: boolean;
  hits: number;
  last_hit_at: Date | null;
  note: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface Redirect {
  id: string;
  sourcePath: string;
  destination: string;
  statusCode: RedirectStatus;
  isEnabled: boolean;
  hits: number;
  lastHitAt: Date | null;
  note: string;
  createdAt: Date;
}

/** What the redirect lookup needs, kept small because it is cached whole. */
export interface RedirectTarget {
  id: string;
  destination: string;
  statusCode: RedirectStatus;
}

// --- 404 log -------------------------------------------------------------------

export interface NotFoundRow {
  path: string;
  hits: number;
  last_referrer: string | null;
  first_seen: Date;
  last_seen: Date;
}

export interface NotFoundEntry {
  path: string;
  hits: number;
  lastReferrer: string | null;
  firstSeen: Date;
  lastSeen: Date;
}

// --- Structured data -------------------------------------------------------------

export type SchemaType = (typeof schemaTypes)[number]["value"];

export interface PostalAddressFields {
  streetAddress: string;
  addressLocality: string;
  addressRegion: string;
  postalCode: string;
  addressCountry: string;
}

export interface OrganizationFields {
  name: string;
  url: string;
  logo: ImageRef | null;
  description: string;
  email: string;
  telephone: string;
  /** Profile URLs (LinkedIn, X…), one per line in the form. */
  sameAs: string[];
  address: PostalAddressFields;
}

export interface LocalBusinessFields extends OrganizationFields {
  /** A schema.org LocalBusiness subtype, e.g. ProfessionalService. */
  businessType: string;
  priceRange: string;
  latitude: string;
  longitude: string;
  /** schema.org openingHours lines, e.g. "Mo-Fr 09:00-17:30". */
  openingHours: string[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqPageFields {
  questions: FaqItem[];
}

export interface ServiceFields {
  name: string;
  serviceType: string;
  description: string;
  areaServed: string;
  url: string;
}

export type SchemaData =
  | { type: "Organization"; data: OrganizationFields }
  | { type: "LocalBusiness"; data: LocalBusinessFields }
  | { type: "FAQPage"; data: FaqPageFields }
  | { type: "Service"; data: ServiceFields };

export interface SeoSchemaRow {
  id: string;
  type: SchemaType;
  name: string;
  target: string;
  data: unknown;
  is_enabled: boolean;
  sort_order: number;
  updated_at: Date;
}

export type SeoSchema = SchemaData & {
  id: string;
  name: string;
  /** "site" for every page, or "page:<key>" for one page. */
  target: string;
  isEnabled: boolean;
  sortOrder: number;
  updatedAt: Date;
};
