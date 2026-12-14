import Link from "next/link";
import { Arrow } from "@/components/icons";
import { servicePath } from "@/lib/content-paths";
import type { ServiceRelatedCardProps } from "@/types/site";

/** A related service on a service page: its number, name and one line. */
export function ServiceRelatedCard({ service, n }: ServiceRelatedCardProps) {
  return (
    <Link
      href={servicePath(service.slug)}
      className="group relative flex min-h-[260px] flex-col gap-2.5 rounded-[22px] bg-surface px-6 py-6.5 shadow-[inset_0_0_0_1px_var(--line),var(--shadow)] [transition:transform_0.7s_var(--ease-out-expo),box-shadow_0.4s] hover:-translate-y-1.5 hover:shadow-[inset_0_0_0_1px_var(--accent),var(--shadow)] max-lg:min-h-[200px]"
      data-reveal
    >
      <small className="text-xs leading-none font-semibold tracking-[0.1em] text-accent">{n}</small>
      <b className="mt-auto font-display text-[30px] leading-none font-bold tracking-[-0.04em]">{service.title}</b>
      <span className="text-[14.5px] leading-[1.45] text-fg-2">{service.shortDescription}</span>
      <i className="absolute top-5 right-5 grid size-9 place-items-center rounded-full shadow-[inset_0_0_0_1px_var(--line-2)] [transition:background-color_0.4s,color_0.4s,rotate_0.6s_var(--ease-out-expo)] group-hover:rotate-45 group-hover:bg-accent group-hover:text-accent-ink [&_svg]:size-[13px]">
        <Arrow />
      </i>
    </Link>
  );
}
