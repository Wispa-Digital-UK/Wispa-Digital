import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";
import { postPath } from "@/lib/blog";
import { listPublishedPosts } from "@/services/blog-posts";
import { getSitemapPages } from "@/services/seo";

/** sitemap.xml: every public page, with when it was last edited in the page builder, then every published post. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [pages, posts] = await Promise.all([getSitemapPages(), listPublishedPosts()]);
  return [
    ...pages.map((page) => ({
      url: `${siteUrl}${page.path === "/" ? "" : page.path}`,
      lastModified: page.lastModified ?? undefined,
      changeFrequency: "monthly" as const,
      priority: page.path === "/" ? 1 : 0.8,
    })),
    ...posts.map((post) => ({
      url: `${siteUrl}${postPath(post.slug)}`,
      lastModified: post.updatedAt,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
