import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { CmsImage } from "@/components/ui/CmsImage";
import { technologyCategories } from "@/config/options";
import type { TechStackListProps } from "@/types/site";

/** Technologies as chips, one row per category, revealed as they scroll in. */
export function TechStackList({ n, content, items }: TechStackListProps) {
  const groups = technologyCategories
    .map((category) => ({ ...category, items: items.filter((item) => item.category === category.value) }))
    .filter((group) => group.items.length);
  return (
    <RevealSection className="relative section-y" aria-labelledby="stack-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="stack-h" title={<Accent text={content.title} />}>
          {content.lead ? (
            <p className="type-lead" data-reveal>
              {content.lead}
            </p>
          ) : null}
        </SectionHead>
        <dl className="border-t border-line-2">
          {groups.map((group) => (
            <div key={group.value} className="grid grid-cols-[minmax(0,220px)_minmax(0,1fr)] items-start gap-6 border-b border-line-2 py-[clamp(20px,2.4vw,32px)] max-md:grid-cols-1 max-md:gap-4" data-reveal>
              <dt className="pt-2.5 type-label text-muted">{group.label}</dt>
              <dd>
                <ul className="flex flex-wrap gap-2.5">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="inline-flex h-11 items-center gap-2.5 rounded-full px-4.5 text-[15px] font-semibold text-fg shadow-[inset_0_0_0_1px_var(--line-2)]"
                      title={item.description ?? undefined}
                    >
                      {item.logo ? <CmsImage image={item.logo} alt="" sizes="20px" className="size-5 shrink-0 object-contain" /> : null}
                      {item.name}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </RevealSection>
  );
}
