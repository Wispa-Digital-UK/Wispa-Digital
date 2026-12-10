"use client";

import { useEffect, useRef, useState } from "react";
import { pageTemplate } from "@/lib/page-builder";
import { cn } from "@/lib/utils";
import type { EditorDevice, PreviewFrameProps } from "@/types/editor";
import type { EditorMessage, PreviewMessage } from "@/types/page-builder";

/** The width each device previews at. Desktop is scaled down to fit, so it always shows the desktop layout. */
const WIDTHS: Record<EditorDevice, number> = { desktop: 1440, tablet: 834, mobile: 390 };
const GUTTER = 24;

/**
 * The live page in an iframe (/preview/<page>). The editor sends it every change over postMessage,
 * so typing shows up straight away, before anything is saved; clicks in the preview select sections here.
 */
export function PreviewFrame({ pageKey, document, device, focusId, onSelect }: PreviewFrameProps) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(0); // bumps each time the preview (re)loads and says hello

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setArea({ width: entry.contentRect.width, height: entry.contentRect.height }));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent<PreviewMessage>) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "wispa:preview-ready") setReady((n) => n + 1);
      if (event.data?.type === "wispa:select") onSelect(event.data.id);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onSelect]);

  const post = (message: EditorMessage) => frame.current?.contentWindow?.postMessage(message, window.location.origin);

  useEffect(() => {
    if (!ready) return;
    // A short wait keeps fast typing from re-rendering the whole page on every key.
    const t = setTimeout(() => post({ type: "wispa:document", document }), 60);
    return () => clearTimeout(t);
  }, [ready, document]);

  useEffect(() => {
    if (ready) post({ type: "wispa:focus", id: focusId });
  }, [ready, focusId]);

  const width = WIDTHS[device];
  const available = Math.max(0, area.width - GUTTER * 2);
  const scale = available ? Math.min(1, available / width) : 1;
  const height = Math.max(0, area.height - GUTTER * 2);

  return (
    <div ref={box} className="relative h-full overflow-hidden bg-ink-100 bg-[radial-gradient(var(--color-ink-200)_1px,transparent_1px)] [background-size:16px_16px]">
      {area.width ? (
        <div
          className={cn(
            "absolute top-6 left-1/2 -translate-x-1/2 overflow-hidden bg-[#04070c] shadow-[0_0_0_1px_rgb(11_18_32/0.08),0_24px_60px_-24px_rgb(11_18_32/0.45)] transition-[width] duration-300",
            device === "desktop" ? "rounded-lg" : "rounded-[22px]",
          )}
          style={{ width: width * scale, height }}
        >
          <iframe
            ref={frame}
            key={pageKey}
            src={`/preview/${pageKey}`}
            title={`Preview of the ${pageTemplate(pageKey).title} page`}
            className="origin-top-left border-0"
            style={{ width, height: height / scale, transform: `scale(${scale})` }}
          />
          {!ready ? (
            <div className="absolute inset-0 grid place-items-center bg-[#04070c]" aria-hidden="true">
              <span className="size-6 animate-spin rounded-full border-2 border-white/15 border-t-white/70" />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
