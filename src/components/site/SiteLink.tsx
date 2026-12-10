import Link from "next/link";
import type { SiteLinkProps } from "@/types/site";

/** An anchor that uses client-side navigation for internal paths and a plain `<a>` for everything else. */
export function SiteLink({ href, ...props }: SiteLinkProps) {
  if (href.startsWith("/")) return <Link href={href} {...props} />;
  return <a href={href} {...props} />;
}
