"use client";

import Cal from "@calcom/embed-react";
import type { CalBookerProps } from "@/types/portal";

/**
 * Cal.com's booker, inline. Its script comes from our own Cal.com, so the booker always matches the instance; the
 * config carries the client's name and email and the signed project reference the webhook files the booking under.
 */
export function CalBooker({ embed, label }: CalBookerProps) {
  return (
    <section aria-label={label} className="h-[min(680px,calc(100dvh-10rem))] min-h-[480px] w-full overflow-auto rounded-xl border border-line bg-white">
      <Cal
        namespace="portal-booking"
        calOrigin={embed.origin}
        embedJsUrl={`${embed.origin}/embed/embed.js`}
        calLink={embed.calLink}
        config={{ ...embed.config, layout: "month_view" }}
        className="size-full"
      />
    </section>
  );
}
