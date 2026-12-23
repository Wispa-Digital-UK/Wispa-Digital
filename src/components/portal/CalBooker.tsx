"use client";

import Cal from "@calcom/embed-react";
import type { CalBookerProps } from "@/types/portal";

/**
 * Cal.com's booker, inline. Its script comes from the same Cal.com as the booking page (app.cal.com on Cloud); the
 * config carries the client's name and email and the signed project reference the webhook files the booking under, and
 * asks for its dark theme so it sits in the portal like the rest of the page.
 */
export function CalBooker({ embed, label }: CalBookerProps) {
  return (
    <section aria-label={label} className="h-[min(680px,calc(100dvh-10rem))] min-h-[480px] w-full overflow-auto rounded-xl border border-line bg-card">
      <Cal
        namespace="portal-booking"
        calOrigin={embed.origin}
        embedJsUrl={embed.scriptUrl}
        calLink={embed.calLink}
        config={{ ...embed.config, layout: "month_view", theme: "dark" }}
        className="size-full"
      />
    </section>
  );
}
