import { Accent } from "@/components/site/Accent";
import type { CaseAsideHeadProps } from "@/types/site";
import { CaseRuleLabel } from "./CaseRuleLabel";

/** The head of a panel beside media: a rule label, a heading and a short paragraph, each only when filled in. */
export function CaseAsideHead({ label, title, text }: CaseAsideHeadProps) {
  if (!label && !title && !text) return null;
  return (
    <div className="grid gap-[clamp(16px,1.6vw,24px)]" data-reveal>
      {label ? <CaseRuleLabel>{label}</CaseRuleLabel> : null}
      {title ? (
        <h3 data-case-split className="font-display text-[clamp(28px,2.7vw,52px)] leading-[1.05] font-bold tracking-[-0.04em] text-balance [&_em]:text-accent [&_em]:not-italic">
          <Accent text={title} />
        </h3>
      ) : null}
      {text ? <p className="max-w-[36em] text-[clamp(16px,1.15vw,19px)] leading-[1.65] text-fg-2">{text}</p> : null}
    </div>
  );
}
