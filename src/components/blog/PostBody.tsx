import { CopyLink } from "@/components/site/CopyLink";
import { RevealSection } from "@/components/site/RevealSection";
import { RichText } from "@/components/site/RichText";
import { TextLink } from "@/components/site/TextLink";
import type { PostBodyProps } from "@/types/site";

/** A post's article: "On this page" links and sharing in a sticky column beside the body, then a link to the department it files under. */
export function PostBody({ post, headings, department }: PostBodyProps) {
  return (
    <RevealSection className="relative section-y" aria-label="Article" split={false}>
      <div className="wrap grid grid-cols-[minmax(200px,0.3fr)_minmax(0,1fr)] items-start gap-[clamp(32px,6vw,110px)] max-lg:grid-cols-1">
        <aside className="sticky top-30 grid gap-7 max-lg:static max-lg:order-2" data-reveal>
          {headings.length > 1 ? (
            <nav aria-label="On this page" className="grid gap-3.5">
              <span className="text-[11.5px] leading-none font-semibold tracking-[0.16em] text-muted uppercase">On this page</span>
              <ol className="grid border-t border-line-2">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a
                      href={`#${h.id}`}
                      className="block border-b border-line-2 py-3 text-[15px] leading-[1.35] text-fg-2 transition-[color,padding] duration-500 ease-out-expo hover:pl-1.5 hover:text-fg"
                    >
                      {h.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <CopyLink />
        </aside>
        <div className="max-w-[720px]">
          <RichText doc={post.body} />
          {department ? (
            <aside className="mt-[2.6em] grid justify-items-start gap-2.5 rounded-[20px] bg-surface px-7 py-6 shadow-[inset_0_0_0_1px_var(--line)]" data-reveal>
              <p className="text-[clamp(17px,1.2vw,19px)] leading-[1.7] text-fg">
                Want help with this? Our {department.label} department does exactly this kind of work.
              </p>
              <TextLink href={department.href} label={`Explore ${department.label}`} />
            </aside>
          ) : null}
        </div>
      </div>
    </RevealSection>
  );
}
