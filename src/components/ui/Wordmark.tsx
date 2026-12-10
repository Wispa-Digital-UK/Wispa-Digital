import { Signal } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { WordmarkProps } from "@/types/ui";

const tones = {
  // Same gradients and ink as the public site's `.logo` (dark sections and `.light` bands).
  dark: { word: "from-[#8af1ec] to-[#13c2cc]", ink: "text-[#edf4f6]" },
  light: { word: "from-[#17b4bc] to-[#076a70]", ink: "text-[#060b10]" },
};

/**
 * The website's WiSPA DIGITAL wordmark, built from type like the public site's nav logo.
 * Sized by font size: pass a text-* class. Line height is set on the inner spans because
 * tailwind-merge drops `leading-*` when a font-size class is merged in after it.
 */
export function Wordmark({ tone = "dark", className }: WordmarkProps) {
  const t = tones[tone];
  return (
    <span role="img" aria-label="Wispa Digital" className={cn("inline-flex flex-col items-center gap-[0.12em] font-brand leading-none", className)}>
      <span aria-hidden="true" className={cn("relative bg-linear-to-b bg-clip-text leading-none font-extrabold tracking-[-0.01em] text-transparent", t.word)}>
        Wi
        <span className={cn("relative inline-block [-webkit-text-fill-color:currentColor]", t.ink)}>
          S
          <Signal className="absolute bottom-full left-1/2 mb-[0.04em] -ml-[0.52em] w-[1.05em]" />
        </span>
        PA
      </span>
      <span aria-hidden="true" className={cn("pl-[0.42em] text-[0.34em] leading-none font-semibold tracking-[0.42em] uppercase", t.ink)}>Digital</span>
    </span>
  );
}
