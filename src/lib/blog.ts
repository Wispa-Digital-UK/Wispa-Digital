import { siteUrl } from "@/config/site";
import type { BlogPost } from "@/types/models/content";
import type { CaseFilter } from "@/types/site";

export const postPath = (slug: string) => `/blog/${slug}`;

/** The department a post files under: the first of its tags that names one, else its first tag. */
export function postCategory(post: BlogPost, departments: CaseFilter[]): string | null {
  for (const tag of post.tags) {
    const department = departments.find((d) => d.label.toLowerCase() === tag.toLowerCase());
    if (department) return department.label;
  }
  return post.tags[0] ?? null;
}

/** Up to `count` other posts to read next: those in the same category first, then the newest of the rest. */
export function relatedPosts(posts: BlogPost[], post: BlogPost, departments: CaseFilter[], count = 2): BlogPost[] {
  const category = postCategory(post, departments);
  const others = posts.filter((p) => p.id !== post.id);
  const same = others.filter((p) => category !== null && postCategory(p, departments) === category);
  return [...same, ...others.filter((p) => !same.includes(p))].slice(0, count);
}

/* Each department tints a post card's artwork slightly differently; anything else keeps the house teal. */
const artHues: Record<string, string> = {
  design: "[--hue:190]",
  development: "[--hue:170]",
  content: "[--hue:200]",
  seo: "[--hue:160]",
  ai: "[--hue:184]",
};

/** The class setting a post artwork's hue for its category. */
export function postArtHue(category: string | null): string {
  return artHues[category?.toLowerCase() ?? ""] ?? "[--hue:178]";
}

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
