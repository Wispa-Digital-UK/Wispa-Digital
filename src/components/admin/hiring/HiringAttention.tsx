import { ArrowRight, CircleCheck } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import type { HiringAttentionProps } from "@/types/hiring";

/** The Overview's to-do list: each kind of waiting work with how many, linking to where it gets done. */
export function HiringAttention({ items }: HiringAttentionProps) {
  return (
    <section aria-labelledby="hiring-attention" className="rounded-panel bg-card p-6 shadow-soft ring-1 ring-line ring-inset">
      <h2 id="hiring-attention" className="text-lg">
        Needs attention
      </h2>
      {items.length ? (
        <ul className="mt-3 divide-y divide-line">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                href={item.href}
                className="group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 transition-colors duration-150 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-400"
              >
                <Badge tone={item.tone} className="min-w-9 justify-center font-semibold tabular-nums">
                  {item.count}
                </Badge>
                <span className="flex-1 text-sm text-ink-800">{item.label}</span>
                <ArrowRight className="size-4 text-ink-300 transition-[color,translate] duration-150 group-hover:translate-x-0.5 group-hover:text-ink-600" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 flex items-center gap-3 rounded-xl bg-paper px-4 py-3.5 text-sm text-ink-600">
          <CircleCheck className="size-5 shrink-0 text-success-600" aria-hidden="true" />
          Nothing is waiting. New applications and closing deadlines will show up here.
        </p>
      )}
    </section>
  );
}
