"use client";

import type { DetailLinkProps } from "@/types/admin";

/** A link inside the details view (email, phone, website). */
export function DetailLink({ href, external = false, children }: DetailLinkProps) {
  return (
    <a
      href={href}
      className="break-all text-accent-700 underline-offset-2 hover:underline"
      {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
    >
      {children}
    </a>
  );
}
