import { cn } from "@/lib/utils";
import type { CaseTypefacesProps } from "@/types/site";

/*
 * Samples are set in the named font when the visitor has it, else a close system fallback for the style,
 * so the page never downloads a client's fonts just to show them.
 */
const styles: Record<string, { stack: string; className: string }> = {
  display: {
    stack: 'Anton, "Bebas Neue", Impact, "Arial Narrow Bold", "Helvetica Neue Condensed Bold", sans-serif',
    className: "text-[clamp(32px,3.8vw,68px)] leading-[0.95] uppercase",
  },
  sans: { stack: 'system-ui, "Segoe UI", Helvetica, Arial, sans-serif', className: "text-[clamp(20px,2vw,36px)] leading-[1.2]" },
  serif: { stack: 'Georgia, "Times New Roman", serif', className: "text-[clamp(20px,2vw,36px)] leading-[1.2]" },
  mono: {
    stack: 'ui-monospace, "JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace',
    className: "text-[clamp(14px,1.15vw,19px)] leading-[1.4] tracking-[0.08em] uppercase",
  },
};

/** A design system's typefaces: the role and font name beside a sample set in it. */
export function CaseTypefaces({ typefaces }: CaseTypefacesProps) {
  return (
    <dl className="overflow-hidden rounded-[clamp(18px,1.6vw,24px)] bg-surface shadow-[inset_0_0_0_1px_var(--line)]" data-reveal>
      {typefaces.map((face, index) => {
        const style = styles[face.style] ?? styles.sans;
        return (
          <div
            key={`${face.role}-${index}`}
            className="grid grid-cols-[minmax(110px,0.24fr)_minmax(0,1fr)] items-center gap-x-8 gap-y-3 border-line not-first:border-t px-[clamp(20px,2vw,34px)] py-[clamp(20px,2vw,32px)] max-xs:grid-cols-1"
          >
            <dt>
              <span className="type-label block text-muted">{face.role}</span>
              <span className="mt-2 block text-[15.5px] text-fg-2">{face.name}</span>
            </dt>
            <dd className={cn("min-w-0 break-words text-fg", style.className)} style={{ fontFamily: `"${face.name.replace(/["\\]/g, "")}", ${style.stack}` }}>
              {face.sample || face.name}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
