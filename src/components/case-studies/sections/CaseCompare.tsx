import type { CaseSectionComponentProps } from "@/types/site";
import { CaseCaption } from "../CaseCaption";
import { CaseCompareSlider } from "./CaseCompareSlider";

/** A before / after pair with a slider between them, and its caption. */
export function CaseCompare({ settings }: CaseSectionComponentProps<"compare">) {
  return (
    <figure className="min-w-0" data-reveal>
      <CaseCompareSlider
        before={settings.before}
        after={settings.after}
        beforeLabel={settings.beforeLabel || "Before"}
        afterLabel={settings.afterLabel || "After"}
      />
      {settings.caption ? <CaseCaption>{settings.caption}</CaseCaption> : null}
    </figure>
  );
}
