import Link from "next/link";
import { RichText } from "@/components/site/RichText";
import { TextLink } from "@/components/site/TextLink";
import { CmsImage } from "@/components/ui/CmsImage";
import { postJsonLd, postPath } from "@/lib/blog";
import { redirectOrNotFound } from "@/lib/moved";
import { getPublishedPost, listPublishedPosts } from "@/services/blog-posts";
import type { PostArticleProps } from "@/types/site";
import { PostCard } from "./PostCard";
import { PostMeta } from "./PostMeta";
import { PostTags } from "./PostTags";

const crumbLink = "text-fg-2 transition-colors duration-300 ease-[ease] hover:text-accent";

/** One blog post: header, cover, body and a couple of other posts to read next. */
export async function PostArticle({ params }: PostArticleProps) {
  const { slug } = await params;
  const [post, recent] = await Promise.all([getPublishedPost(slug), listPublishedPosts({ limit: 4 })]);
  if (!post) return redirectOrNotFound(postPath(slug));
  const more = recent.filter((p) => p.id !== post.id).slice(0, 2);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: postJsonLd(post) }} />
      <article aria-labelledby="post-title">
        <header className="relative isolate overflow-hidden pt-[clamp(150px,18vh,200px)] pb-[clamp(36px,4vw,56px)] before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(55%_70%_at_80%_20%,var(--glow),transparent_70%)] max-lg:pt-32.5">
          <div className="wrap max-w-[800px]">
            <nav className="mb-8 flex animate-lift flex-wrap gap-2.5 text-[13.5px] leading-none font-medium text-muted" aria-label="Breadcrumb">
              <Link href="/" className={crumbLink}>
                Wispa
              </Link>
              <span aria-hidden="true">/</span>
              <Link href="/blog" className={crumbLink}>
                Blog
              </Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page" className="line-clamp-1 text-fg">
                {post.title}
              </span>
            </nav>
            <PostTags post={post} className="animate-lift" />
            <h1 id="post-title" className="type-display mt-6 animate-lift text-[clamp(40px,5vw,80px)] leading-[1.02] text-balance">
              {post.title}
            </h1>
            {post.excerpt ? <p className="type-lead mt-6 max-w-[36em] animate-lift">{post.excerpt}</p> : null}
            <PostMeta post={post} className="mt-8 animate-lift border-t border-line pt-6" />
          </div>
        </header>
        {post.cover ? (
          <div className="wrap max-w-[1120px]">
            <div className="relative aspect-[16/9] overflow-hidden rounded-panel bg-surface-2">
              <CmsImage image={post.cover} fill preload sizes="(min-width: 1180px) 1120px, 100vw" />
            </div>
          </div>
        ) : null}
        <div className="wrap max-w-[800px] pt-[clamp(28px,3.5vw,48px)] pb-[clamp(80px,9vw,140px)]">
          <RichText doc={post.body} />
          <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
            <TextLink href="/blog" label="All posts" arrow="w" />
            <TextLink href="/contact" label="Start a project" />
          </div>
        </div>
      </article>
      {more.length ? (
        <section className="border-t border-line bg-canvas-2 py-[clamp(80px,9vw,140px)]" aria-labelledby="more-h">
          <div className="wrap">
            <h2 id="more-h" className="mb-10 font-display text-[clamp(30px,3vw,46px)] leading-[1.05] font-bold tracking-[-0.04em]">
              Keep <em className="text-accent not-italic">reading</em>
            </h2>
            <div className="grid grid-cols-2 gap-[clamp(18px,2vw,28px)] max-md:grid-cols-1">
              {more.map((p) => (
                <PostCard key={p.id} post={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
