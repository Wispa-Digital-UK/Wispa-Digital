import { getPortalSession } from "@/lib/portal-auth";
import type { PortalNavGateProps } from "@/types/portal";
import { PortalNav } from "./PortalNav";

/** The portal's tabs for this login: Messages only shows when its permissions include it. */
export async function PortalNavGate({ layout }: PortalNavGateProps) {
  const actor = await getPortalSession();
  return <PortalNav layout={layout} permissions={actor?.permissions} />;
}
