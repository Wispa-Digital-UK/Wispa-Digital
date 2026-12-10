import type { MetadataRoute } from "next";
import { robotsRules } from "@/lib/robots";
import { getSeoSettings } from "@/services/seo";

/** robots.txt, built from the SEO settings. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  return robotsRules(await getSeoSettings());
}
