"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import { schemaJsonLd } from "@/lib/json-ld";
import type { JsonLdPreviewProps } from "@/types/admin";

/** The JSON-LD this entry prints into the page, updating as the form changes, with links to Google's checkers. */
export function JsonLdPreview({ schema, site }: JsonLdPreviewProps) {
  const output = JSON.stringify(schemaJsonLd(schema, site), null, 2);
  const { copied, copy } = useCopyToClipboard();
  return (
    <>
      <pre className="max-h-[28rem] overflow-auto bg-night px-5 py-4 font-mono text-[12px] leading-relaxed whitespace-pre text-white/85">{output}</pre>
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3.5">
        <Button size="sm" variant="secondary" onClick={() => copy(output)}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {copied ? "Copied" : "Copy JSON"}
        </Button>
        <a
          href="https://search.google.com/test/rich-results"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-700 hover:bg-ink-100"
        >
          Rich Results Test <ExternalLink className="size-3.5" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      <p className="border-t border-line px-5 py-3 text-xs text-ink-500">Paste the copied JSON into the test, or test the live page once saved.</p>
    </>
  );
}
