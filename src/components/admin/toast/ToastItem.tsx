import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ToastItemProps } from "@/types/ui";

const icons = { success: CheckCircle2, error: AlertCircle, info: Info };

const tones = {
  success: "text-success-600",
  error: "text-danger-600",
  info: "text-accent-600",
};

/** One toast: an icon in its tone, the message and a close button. */
export function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const Icon = icons[toast.tone];
  return (
    <li
      role={toast.tone === "error" ? "alert" : "status"}
      className="pointer-events-auto flex w-full animate-rise items-start gap-3 rounded-2xl border border-line bg-card/95 px-4 py-3 text-sm text-ink-900 shadow-lift backdrop-blur-xl"
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tones[toast.tone])} aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-5">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
        className="-mr-1 grid size-6 shrink-0 place-items-center rounded-md text-ink-400 transition-colors duration-150 hover:bg-ink-100 hover:text-ink-900"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}
