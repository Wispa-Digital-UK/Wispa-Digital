"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/site/Button";

/** Copies the page's address. Where the clipboard is unavailable, it shows the address to copy by hand. */
export function CopyLink() {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), state === "fail" ? 12000 : 4000);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    const here = window.location.href.split("#")[0];
    setUrl(here);
    try {
      await navigator.clipboard.writeText(here);
      setState("done");
    } catch {
      setState("fail");
    }
  };

  return (
    <div className="grid justify-items-start gap-2.5">
      <Button label="Copy link" variant="ghost" size="sm" onClick={copy} magnetic={false} />
      <p role="status" className="min-h-[1.4em] text-sm text-muted">
        {state === "done" ? "Link copied." : null}
        {state === "fail" ? (
          <>
            Couldn’t copy. The link is <span className="text-fg select-all [overflow-wrap:anywhere]">{url}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}
