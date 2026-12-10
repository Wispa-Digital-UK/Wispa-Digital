import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { CmsImage } from "@/components/ui/CmsImage";
import { initials } from "@/lib/text";
import type { TestimonialGridProps } from "@/types/site";

/** Client quotes as cards, each with its author, revealed as they scroll in. */
export function TestimonialGrid({ n, content, items }: TestimonialGridProps) {
  return (
    <RevealSection className="relative section-y" aria-labelledby="testimonials-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="testimonials-h" title={<Accent text={content.title} />} />
        <ul className="grid grid-cols-3 gap-[clamp(16px,2vw,28px)] max-lg:grid-cols-2 max-md:grid-cols-1">
          {items.map((item) => {
            const byline = [item.authorRole, item.company].filter(Boolean).join(", ");
            return (
              <li key={item.id} data-reveal>
                <figure className="flex h-full flex-col justify-between gap-8 rounded-panel bg-surface p-[clamp(24px,2.6vw,40px)] shadow-[inset_0_0_0_1px_var(--line)]">
                  <blockquote className="font-display text-[clamp(18px,1.5vw,22px)] leading-[1.45] font-medium tracking-[-0.02em] text-fg">
                    <span className="mb-3 block font-display text-[56px] leading-[0.6] text-accent" aria-hidden="true">
                      “
                    </span>
                    {item.quote}
                  </blockquote>
                  <figcaption className="flex items-center gap-3.5">
                    {item.avatar ? (
                      <CmsImage image={item.avatar} alt="" sizes="44px" className="size-11 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-canvas-2 text-[13px] font-bold text-muted" aria-hidden="true">
                        {initials(item.authorName)}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold text-fg">{item.authorName}</span>
                      {byline ? <span className="block text-[13px] text-muted">{byline}</span> : null}
                    </span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </RevealSection>
  );
}
