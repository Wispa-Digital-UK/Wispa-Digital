import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortalPlaceholder } from "@/components/portal/PortalPlaceholder";
import { portalSections } from "@/config/portal";
import { requireClientSession } from "@/lib/portal-auth";

export async function generateMetadata({ params }: PageProps<"/portal/[section]">): Promise<Metadata> {
  const { section } = await params;
  return { title: Object.hasOwn(portalSections, section) ? portalSections[section].title : "Not found" };
}

/** The portal tabs still to come (deliverables, invoices, …). Any other segment is a 404. */
export default async function PortalSectionPage({ params }: PageProps<"/portal/[section]">) {
  const [, { section }] = await Promise.all([requireClientSession(), params]);
  if (!Object.hasOwn(portalSections, section)) notFound();
  return <PortalPlaceholder section={portalSections[section]} />;
}
