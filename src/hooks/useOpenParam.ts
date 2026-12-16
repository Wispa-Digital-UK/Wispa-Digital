"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { useIsClient } from "@/hooks/useIsClient";

/**
 * Which record a URL drawer shows: `?open=<id>`. `id` stays on the last record while the drawer slides
 * shut; `close` drops the parameter with the History API, so nothing re-renders on the server.
 */
export function useOpenParam() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const client = useIsClient();
  const openId = searchParams.get("open");
  const open = client && Boolean(openId);

  const [shownId, setShownId] = useState(openId);
  if (openId && openId !== shownId) setShownId(openId);

  const rest = new URLSearchParams(searchParams);
  rest.delete("open");
  const closeHref = rest.size ? `${pathname}?${rest}` : pathname;
  const close = useCallback(() => window.history.pushState(null, "", closeHref), [closeHref]);

  return { id: openId ?? shownId, open, close, closeHref };
}
