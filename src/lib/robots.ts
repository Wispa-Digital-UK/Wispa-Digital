import type { MetadataRoute } from "next";
import { AI_CRAWLERS, PRIVATE_PATHS } from "@/config/seo";
import { seoBaseUrl } from "@/lib/seo";
import type { SeoSettings } from "@/types/seo";

type RobotsSeo = Pick<SeoSettings, "robotsIndex" | "robotsBlockAi" | "robotsDisallow" | "canonicalUrl">;

/** robots.txt rules from the SEO settings: indexing on or off, paths kept out, AI crawlers turned away. Private areas are always closed. */
export function robotsRules(seo: RobotsSeo): MetadataRoute.Robots {
  if (!seo.robotsIndex) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS, ...seo.robotsDisallow] },
      ...(seo.robotsBlockAi ? [{ userAgent: [...AI_CRAWLERS], disallow: "/" }] : []),
    ],
    sitemap: `${seoBaseUrl(seo)}/sitemap.xml`,
  };
}

const lines = (key: string, value: string | string[] | undefined) => [value ?? []].flat().map((item) => `${key}: ${item}`);

/** The rules as the robots.txt text crawlers read, for the admin preview. */
export function robotsText(seo: RobotsSeo): string {
  const robots = robotsRules(seo);
  const groups = [robots.rules].flat().map((rule) =>
    [...lines("User-Agent", rule.userAgent), ...lines("Allow", rule.allow), ...lines("Disallow", rule.disallow)].join("\n"),
  );
  return [...groups, ...lines("Sitemap", robots.sitemap)].join("\n\n");
}
