import { ButtonLink } from "@/components/site/ButtonLink";
import type { CaseNoteProps } from "@/types/site";

/** An outlined note under the case studies: more work is on the way, ask for relevant examples. */
export function CaseNote({ noteTitle, noteText, noteLabel, noteHref }: CaseNoteProps) {
  return (
    <div
      className="mt-[clamp(40px,5vw,96px)] flex items-center justify-between gap-x-10 gap-y-6 rounded-[22px] p-[clamp(24px,2.8vw,40px)] shadow-[inset_0_0_0_1px_var(--line-2)] max-md:flex-col max-md:items-start"
      data-reveal
    >
      <div className="grid gap-2">
        <h3 className="font-display text-[clamp(20px,1.4vw,26px)] leading-[1.2] font-bold tracking-[-0.03em]">{noteTitle}</h3>
        <p className="max-w-[40em] leading-[1.6] text-fg-2">{noteText}</p>
      </div>
      <ButtonLink href={noteHref} label={noteLabel} className="shrink-0" />
    </div>
  );
}
