import { Accent } from "@/components/site/Accent";
import { RevealSection } from "@/components/site/RevealSection";
import { SectionHead } from "@/components/site/SectionHead";
import { CmsImage } from "@/components/ui/CmsImage";
import { initials } from "@/lib/text";
import type { TeamGridProps } from "@/types/site";

/** The team as a grid of portraits with name, role and LinkedIn, revealed as it scrolls in. */
export function TeamGrid({ n, content, members }: TeamGridProps) {
  return (
    <RevealSection className="relative section-y" aria-labelledby="team-h">
      <div className="wrap">
        <SectionHead n={n} label={content.label} titleId="team-h" title={<Accent text={content.title} />}>
          {content.lead ? (
            <p className="type-lead" data-reveal>
              {content.lead}
            </p>
          ) : null}
        </SectionHead>
        <ul className="grid grid-cols-4 gap-x-[clamp(16px,2vw,28px)] gap-y-12 max-lg:grid-cols-3 max-md:grid-cols-2">
          {members.map((member) => (
            <li key={member.id} data-reveal>
              <div className="relative aspect-[4/5] overflow-hidden rounded-panel bg-surface shadow-[inset_0_0_0_1px_var(--line)]">
                {member.photo ? (
                  <CmsImage image={member.photo} alt={member.photo.alt || member.name} fill sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw" className="object-cover" />
                ) : (
                  <span className="grid size-full place-items-center font-display text-[clamp(40px,5vw,72px)] font-bold tracking-[-0.05em] text-muted" aria-hidden="true">
                    {initials(member.name)}
                  </span>
                )}
              </div>
              <p className="mt-4 font-display text-[clamp(18px,1.5vw,22px)] leading-tight font-semibold tracking-[-0.03em]">{member.name}</p>
              <p className="mt-1 text-sm text-muted">{member.role}</p>
              {member.linkedinUrl ? (
                <a
                  href={member.linkedinUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 inline-block text-[13px] font-semibold text-fg-2 underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
                >
                  LinkedIn<span className="sr-only">: {member.name} (opens in a new tab)</span>
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </RevealSection>
  );
}
