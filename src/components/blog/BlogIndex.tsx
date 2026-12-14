import { caseFilters } from "@/lib/service-pages";
import { listPublishedPosts } from "@/services/blog-posts";
import { listPublishedServices } from "@/services/service-catalog";
import type { SectionProps } from "@/types/page-builder";
import { BlogIndexGrid } from "./BlogIndexGrid";

/**
 * The blog hub: every published post, newest first, filtered by the departments under Services.
 * Both lists are read (cached) on the server; only the filtering runs in the browser.
 */
export default async function BlogIndex({ n, content }: SectionProps<"blogIndex">) {
  const [posts, services] = await Promise.all([listPublishedPosts(), listPublishedServices()]);
  return <BlogIndexGrid n={n} content={content} posts={posts} departments={caseFilters(services)} />;
}
