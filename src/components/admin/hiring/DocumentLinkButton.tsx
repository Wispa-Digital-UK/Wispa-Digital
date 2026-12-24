"use client";

import { Download, Eye } from "lucide-react";
import { useTransition } from "react";
import { documentLinkAction } from "@/app/admin/(shell)/hiring/documents/actions";
import { useToast } from "@/hooks/useToast";
import { tableActionClasses } from "@/lib/ui-classes";
import type { DocumentLinkButtonProps } from "@/types/hiring";

/**
 * Opens (PDFs and images, in a new tab) or downloads an HR file through a short-lived link, asked for on click so
 * the access check and the log happen every time.
 */
export function DocumentLinkButton({ documentId, filename, mode }: DocumentLinkButtonProps) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const preview = mode === "preview";
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`${preview ? "Open" : "Download"} ${filename}`}
      title={preview ? "Open" : "Download"}
      className={tableActionClasses()}
      onClick={() => {
        // Opened before the await, so pop-up blockers see it as the click's own window.
        const tab = preview ? window.open("about:blank", "_blank") : null;
        startTransition(async () => {
          const result = await documentLinkAction(documentId, mode);
          if (!result.ok || !result.data) {
            tab?.close();
            toast(result.ok ? "The file couldn’t be opened." : result.message, "error");
            return;
          }
          if (tab) {
            tab.opener = null;
            tab.location.href = result.data;
          } else {
            window.location.assign(result.data);
          }
        });
      }}
    >
      {preview ? <Eye aria-hidden="true" /> : <Download aria-hidden="true" />}
    </button>
  );
}
