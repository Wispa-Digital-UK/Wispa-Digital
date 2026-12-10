import { siteUrl } from "@/config/site";
import type { BlogPost } from "@/types/models/content";

export const postPath = (slug: string) => `/blog/${slug}`;

/** schema.org BlogPosting for a post page, as a string safe to place inside a <script> tag. */
export function postJsonLd(post: BlogPost): string {
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    url: `${siteUrl}${postPath(post.slug)}`,
    image: post.cover ? [post.cover.src] : undefined,
    keywords: post.tags.length ? post.tags.join(", ") : undefined,
    author: post.author ? { "@type": "Person", name: post.author.name } : { "@type": "Organization", name: "Wispa Digital" },
    publisher: { "@type": "Organization", name: "Wispa Digital", url: siteUrl },
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
