import type { Metadata } from "next";
import { PostCard } from "@/components/blog/PostCard";
import MotionKit from "@/components/MotionKit";
import PageHero from "@/components/PageHero";
import { listPublishedPosts } from "@/services/blog-posts";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes from the Wispa Digital studio on strategy, design, web performance and building products that grow.",
  alternates: { canonical: "/blog" },
};

/** The blog index. Static: the list is cached until a post is saved, and refreshed every few minutes for scheduled posts. */
export default async function BlogPage() {
  const posts = await listPublishedPosts();

  return (
    <main id="main">
      <PageHero
        n=""
        content={{
          crumb: "Blog",
          label: "Journal",
          title: "Notes from the *studio.*",
          lead: "What we learn shipping websites, products and AI for growing teams: process, performance and the decisions behind the work.",
          primaryLabel: "",
          primaryHref: "",
          secondaryLabel: "",
          secondaryHref: "",
          art: "work",
        }}
      />
      <section className="relative section-y" aria-label="Posts">
        <div className="wrap">
          {posts.length ? (
            <div className="grid grid-cols-3 gap-[clamp(18px,2vw,28px)] max-lg:grid-cols-2 max-md:grid-cols-1">
              {posts.map((post, i) => (
                <PostCard key={post.id} post={post} featured={i === 0} />
              ))}
            </div>
          ) : (
            <div className="grid justify-items-center gap-3 rounded-panel border border-dashed border-line-2 px-6 py-20 text-center">
              <h2 className="font-display text-[clamp(26px,2.4vw,36px)] leading-[1.1] font-bold tracking-[-0.03em]">No posts yet</h2>
              <p className="max-w-[32em] text-fg-2">The first notes from the studio are on their way. Check back soon.</p>
            </div>
          )}
        </div>
      </section>
      <MotionKit />
    </main>
  );
}
