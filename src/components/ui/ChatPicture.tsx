"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { buttonClasses } from "@/lib/ui-classes";
import { formatBytes } from "@/lib/utils";
import type { ChatPictureProps } from "@/types/ui";

/** A picture in a conversation. Clicking it shows it large over the page. */
export function ChatPicture({ href, filename, size }: ChatPictureProps) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open ${filename}`}
        className="block w-56 max-w-full overflow-hidden rounded-xl border border-line bg-card text-left text-xs font-medium text-ink-700 transition-colors hover:border-accent-400/40 hover:text-ink-950"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a private file behind a signed-in route; each load asks for a fresh signed link */}
        <img src={href} alt="" loading="lazy" decoding="async" className="h-36 w-full bg-ink-100 object-cover" />
        <span className="flex items-center gap-2 px-2.5 py-1.5">
          <span className="min-w-0 flex-1 truncate">{filename}</span>
          <span className="shrink-0 font-normal text-ink-400">{formatBytes(size)}</span>
        </span>
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={filename}
        description={formatBytes(size)}
        size="xl"
        footer={
          <a href={href} className={buttonClasses("secondary", "sm")}>
            <Download aria-hidden="true" /> Download
          </a>
        }
      >
        {broken ? (
          <p className="py-10 text-center text-sm text-ink-600">This picture can’t be shown here. Download it to see it.</p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- as above
          <img src={href} alt={filename} onError={() => setBroken(true)} className="mx-auto max-h-[65vh] min-h-24 max-w-full rounded-lg object-contain" />
        )}
      </Modal>
    </>
  );
}
