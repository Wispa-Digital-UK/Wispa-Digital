import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { TextLink } from "@/components/site/TextLink";
import { postCategory } from "@/lib/blog";
import { cardGridClasses } from "@/lib/site-classes";
import type { PostMoreProps } from "@/types/site";
import { PostCard } from "./PostCard";

/** The foot of a post: related reading, or a way back to the blog when there is none. */
export function PostMore({ n, posts, departments }: PostMoreProps) {
  return (
    <RevealSection className="relative section-y" aria-labelledby="pmore-h">
      <div className="wrap">
        <SectionHead
          n={n}
          label="Keep reading"
          titleId="pmore-h"
          title={<Accent text={posts.length ? "More from *the blog.*" : "That’s everything, *for now.*"} />}
          className={posts.length ? undefined : "mb-0"}
        >
          <div data-reveal>
            <TextLink href="/blog" label="All articles" />
          </div>
        </SectionHead>
        {posts.length ? (
          <div className={cardGridClasses}>
            {posts.map((p) => (
              <PostCard key={p.id} post={p} category={postCategory(p, departments)} />
            ))}
          </div>
        ) : null}
      </div>
    </RevealSection>
  );
}
