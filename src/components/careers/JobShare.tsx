import { LinkedIn, XLogo } from "@/components/icons";
import { CopyLink } from "@/components/site/CopyLink";
import type { JobShareProps } from "@/types/site";

const shareButton =
  "grid size-12 place-items-center rounded-full text-fg shadow-[inset_0_0_0_1px_var(--line-2)] transition-[background-color,color,box-shadow,translate] duration-400 hover:-translate-y-0.5 hover:bg-accent hover:text-accent-ink hover:shadow-none [&_svg]:size-4.5";

/** Share a job: LinkedIn and X open their share pages in a new tab; the last button copies the link. */
export function JobShare({ url, title }: JobShareProps) {
  const address = encodeURIComponent(url);
  const text = encodeURIComponent(`${title} at Wispa Digital`);
  return (
    <div className="grid gap-3.5 border-t border-line pt-6">
      <span className="type-label text-muted">Share this role</span>
      <div className="flex flex-wrap items-start gap-2.5">
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${address}`} target="_blank" rel="noopener noreferrer" className={shareButton} aria-label="Share on LinkedIn">
          <LinkedIn />
        </a>
        <a href={`https://twitter.com/intent/tweet?url=${address}&text=${text}`} target="_blank" rel="noopener noreferrer" className={shareButton} aria-label="Share on X">
          <XLogo />
        </a>
        <CopyLink />
      </div>
    </div>
  );
}
