"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/useToast";
import { buttonClasses, controlClasses } from "@/lib/ui-classes";
import { cn } from "@/lib/utils";
import type { CopyLinkFieldProps } from "@/types/billing";

/** A link to pass on (e.g. by WhatsApp), with a copy button. */
export function CopyLinkField({ link, label, hint }: CopyLinkFieldProps) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast("Link copied.", "success");
    } catch {
      toast("Couldn’t copy. Select the link and copy it by hand.", "error");
    }
  };

  return (
    <div className="grid gap-2">
      <div className="flex gap-2">
        <input
          readOnly
          value={link}
          aria-label={label}
          onFocus={(event) => event.currentTarget.select()}
          className={cn(controlClasses, "h-10 min-w-0 flex-1 font-mono text-xs")}
        />
        <button type="button" onClick={copy} className={buttonClasses("secondary", "md")}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      {hint ? <p className="text-xs leading-5 text-ink-500">{hint}</p> : null}
    </div>
  );
}
