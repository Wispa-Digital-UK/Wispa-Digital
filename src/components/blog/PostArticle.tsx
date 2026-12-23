import Light from "@/components/Light";
import PageHero from "@/components/PageHero";
import Contact from "@/components/sections/Contact";
import { CmsImage } from "@/components/ui/CmsImage";
import { postCategory, postJsonLd, postPath, relatedPosts } from "@/lib/blog";
import { redirectOrNotFound } from "@/lib/moved";
import { pageSectionContent } from "@/lib/page-builder";
import { richTextHeadings } from "@/lib/rich-text";
import { caseFilters } from "@/lib/service-pages";
import { formatLongDate } from "@/lib/dates";
import { listPublishedPosts } from "@/services/blog-posts";
import { getPageDocument } from "@/services/page-builder";
import { listPublishedServices } from "@/services/service-catalog";
import type { PostArticleProps } from "@/types/site";
import { PostBody } from "./PostBody";
import { PostMore } from "./PostMore";

/**
 * One blog post: a hero with its category, date and reading time (and its cover, when it has one), the article
 * beside "On this page", related posts, and the contact band from the Blog page.
 */
export async function PostArticle({ params }: PostArticleProps) {
  const { slug } = await params;
  const [posts, services, blogPage] = await Promise.all([listPublishedPosts(), listPublishedServices(), getPageDocument("blog")]);
  const post = posts.find((p) => p.slug === slug);
  if (!post) return redirectOrNotFound(postPath(slug));

  const departments = caseFilters(services);
  const category = postCategory(post, departments);
  const label = [category, post.publishedAt ? formatLongDate(post.publishedAt) : null, `${post.readingMinutes} min read`].filter(Boolean).join(" · ");

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: postJsonLd(post) }} />
      <PageHero
        n="00"
        parent={{ href: "/blog", label: "Blog" }}
        compact
        visual={
          post.cover ? (
            <CmsImage image={post.cover} fill preload alt="" sizes="(min-width: 64rem) 45vw, 100vw" className="object-cover" />
          ) : undefined
        }
        content={{
          crumb: category ?? "Article",
          label,
          title: post.title,
          lead: post.excerpt,
          art: "work",
          primaryLabel: "",
          primaryHref: "",
          secondaryLabel: "",
          secondaryHref: "",
        }}
      />
      <Light>
        <PostBody post={post} headings={richTextHeadings(post.body)} department={departments.find((d) => d.label === category) ?? null} />
      </Light>
      <PostMore n="01" posts={relatedPosts(posts, post, departments)} departments={departments} />
      <Contact n="02" content={pageSectionContent(blogPage, "blog", "contact")} />
    </>
  );
}
