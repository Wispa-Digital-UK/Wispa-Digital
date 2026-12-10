"use client";

import { Check, CircleAlert, X } from "lucide-react";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import type { EditorToastProps } from "@/types/editor";

/** Save and reset results, bottom centre. Success notes leave on their own; errors stay until dismissed. */
export function EditorToast({ notice, onDismiss }: EditorToastProps) {
  useEffect(() => {
    if (notice?.tone !== "success") return;
    const t = setTimeout(onDismiss, 3200);
    return () => clearTimeout(t);
  }, [notice, onDismiss]);

  if (!notice) return null;
  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      className={cn(
        "fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 animate-fade-in items-center gap-2.5 rounded-xl py-2.5 pr-2.5 pl-3.5 text-[13px] font-medium shadow-lift",
        notice.tone === "success" ? "bg-ink-950 text-card" : "border border-danger-600/20 bg-card text-danger-700",
      )}
    >
      {notice.tone === "success" ? <Check className="size-4 text-success-50" aria-hidden="true" /> : <CircleAlert className="size-4" aria-hidden="true" />}
      {notice.text}
      <button type="button" onClick={onDismiss} aria-label="Dismiss" className="rounded-md p-1 opacity-60 hover:opacity-100">
        <X className="size-3.5" />
      </button>
    </div>
  );
}
