import type { Metadata } from "next";
import { Suspense } from "react";
import { PostArticle } from "@/components/blog/PostArticle";
import MotionKit from "@/components/MotionKit";
import { postPath } from "@/lib/blog";
import { redirectOrNotFound } from "@/lib/moved";
import { getPublishedPost, listPublishedPosts } from "@/services/blog-posts";

/** Recent posts prerender at build; older and new ones render on their first visit and are cached from then on.
    The route needs at least one param to build its shell, so with no posts yet it prerenders a slug that 404s. */
export async function generateStaticParams() {
  const posts = await listPublishedPosts({ limit: 20 });
  return posts.length ? posts.map((post) => ({ slug: post.slug })) : [{ slug: "first-post" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  // Crawlers wait for metadata before the page streams, so they get the redirect's real status code here.
  if (!post) return redirectOrNotFound(postPath(slug));
  const images = post.cover ? [{ url: post.cover.src, alt: post.cover.alt }] : undefined;
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt,
    alternates: { canonical: postPath(post.slug) },
    openGraph: {
      type: "article",
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.excerpt,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      tags: post.tags,
      images,
    },
  };
}

/** The post is read inside Suspense, so a slug that wasn't prerendered still gets the page shell straight away. */
export default function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <main id="main">
      <Suspense fallback={<div className="min-h-screen" aria-hidden="true" />}>
        <PostArticle params={params} />
      </Suspense>
      <MotionKit />
    </main>
  );
}
