import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireClientSession } from "@/lib/portal-auth";

export const metadata: Metadata = { title: "Not found" };

/** Any portal address no page answers: the portal's own 404, inside the shell, once the session checks out. */
export default async function PortalMissingPage() {
  await requireClientSession();
  notFound();
}
