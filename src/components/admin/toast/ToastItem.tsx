import { AlertCircle, CheckCircle2, Info, MessageSquare, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { ToastItemProps } from "@/types/ui";

const icons = { success: CheckCircle2, error: AlertCircle, info: Info, message: MessageSquare };

const tones = {
  success: "text-success-600",
  error: "text-danger-600",
  info: "text-accent-600",
  message: "text-accent-600",
};

const actionClass = "rounded-md text-[13px] font-semibold text-accent-700 hover:underline";

/**
 * One toast: an icon in its tone, an optional title over the message, what can be done about it, and a close button.
 * One with a link opens it when clicked. It goes by itself, but not while the mouse or the keyboard is on it.
 */
export function ToastItem({ toast, onDismiss }: ToastItemProps) {
  const { id, stay } = toast;
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const timer = window.setTimeout(() => onDismiss(id), stay);
    return () => window.clearTimeout(timer);
  }, [held, id, stay, onDismiss]);

  const Icon = icons[toast.tone];
  const body = (
    <>
      {toast.title ? <span className="block truncate font-medium text-ink-950">{toast.title}</span> : null}
      <span className={cn("block", toast.title && "mt-0.5 line-clamp-2 text-ink-600")}>{toast.message}</span>
      {toast.href ? <span className="mt-1 block text-xs font-medium text-accent-700">Open</span> : null}
    </>
  );
  return (
    <li
      role={toast.tone === "error" ? "alert" : "status"}
      // A tap on a phone has no way to leave again, so only a mouse holds it.
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="pointer-events-auto flex w-full animate-drop items-start gap-3 rounded-2xl border border-line bg-card/95 px-4 py-3 text-sm text-ink-900 shadow-lift backdrop-blur-xl"
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tones[toast.tone])} aria-hidden="true" />
      {toast.href ? (
        <Link href={toast.href} onClick={() => onDismiss(toast.id)} className="min-w-0 flex-1 leading-5 hover:opacity-90 focus:outline-none">
          {body}
        </Link>
      ) : (
        <div className="min-w-0 flex-1 leading-5">
          <p>{body}</p>
          {toast.actions?.length ? (
            <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
              {toast.actions.map((action) =>
                "href" in action ? (
                  <Link key={action.label} href={action.href} onClick={() => onDismiss(toast.id)} className={actionClass}>
                    {action.label}
                  </Link>
                ) : (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => {
                      onDismiss(toast.id);
                      action.onSelect();
                    }}
                    className={actionClass}
                  >
                    {action.label}
                  </button>
                ),
              )}
            </div>
          ) : null}
        </div>
      )}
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
