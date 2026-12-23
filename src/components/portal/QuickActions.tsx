"use client";

import { ArrowRight, CalendarPlus, FileUp, MessageCircleQuestion, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { shareFileAction } from "@/app/portal/(app)/documents/actions";
import { startThreadAction } from "@/app/portal/(app)/messages/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import type { QuickAction, QuickActionDialog, QuickActionsProps } from "@/types/portal";
import { MessageComposer } from "./MessageComposer";
import { ShareFileFields } from "./ShareFileFields";

const tile =
  "group relative flex h-full w-full flex-col items-start gap-3 overflow-hidden rounded-card border bg-card p-5 text-left shadow-soft transition duration-200 " +
  "hover:-translate-y-0.5 hover:border-accent-400/40 hover:shadow-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500 " +
  "motion-reduce:transition-none motion-reduce:hover:translate-y-0";

/**
 * The overview's "How can we help?": big tiles to request something new (details and files, as a new conversation),
 * share a file, ask a question or book a call. Each opens its form in a dialog, so nothing needs hunting for.
 */
export function QuickActions({ projects, canMessage, canShare, canMeet }: QuickActionsProps) {
  const [open, setOpen] = useState<QuickActionDialog | null>(null);
  const toast = useToast();
  const close = () => setOpen(null);
  const actions: QuickAction[] = [
    { key: "request", icon: Sparkles, title: "Request something new", text: "An idea or extra work? Send the details, with screenshots or a brief.", cta: "Send a request", shown: canMessage },
    { key: "share", icon: FileUp, title: "Share a file", text: "A logo, photos, copy or any document the team needs.", cta: "Upload a file", shown: canShare },
    { key: "question", icon: MessageCircleQuestion, title: "Ask a question", text: "Anything on your mind. We reply within one working day.", cta: "Write to us", shown: canMessage },
    { key: "meet", icon: CalendarPlus, title: "Book a call", text: "Pick a time that suits you to talk it through.", cta: "See times", shown: canMeet },
  ];
  const shown = actions.filter((action) => action.shown);
  if (!shown.length) return null;

  return (
    <>
      <ul className={cn("grid gap-4 sm:grid-cols-2", shown.length > 2 && "xl:grid-cols-4", shown.length === 3 && "xl:grid-cols-3")}>
        {shown.map(({ key, icon: Icon, title, text, cta }, index) => {
          const featured = index === 0;
          const body = (
            <>
              <span className="pointer-events-none absolute -top-12 -right-12 size-32 rounded-full bg-accent-400/15 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100" aria-hidden="true" />
              <span
                className={cn(
                  "grid size-11 place-items-center rounded-xl ring-1 ring-inset",
                  featured ? "bg-accent-400 text-on-accent shadow-glow ring-accent-300" : "bg-accent-400/10 text-accent-600 ring-accent-400/25",
                )}
                aria-hidden="true"
              >
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <span>
                <span className="block text-[15px] font-semibold text-ink-950">{title}</span>
                <span className="mt-1 block text-[13px] leading-5 text-ink-500">{text}</span>
              </span>
              <span className="mt-auto inline-flex items-center gap-1 pt-1 text-[13px] font-semibold text-accent-700">
                {cta} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </>
          );
          const look = cn(tile, featured ? "border-accent-400/40 bg-linear-to-br from-accent-400/[0.12] via-card to-card" : "border-line");
          return (
            <li key={key}>
              {key === "meet" ? (
                <Link href="/portal/meetings" className={look}>
                  {body}
                </Link>
              ) : (
                <button type="button" className={look} onClick={() => setOpen(key)}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {/* Only the open form is on the page: each dialog's fields share names, and so would their ids. */}
      {open === "request" ? (
        <Modal
          open
          onClose={close}
          title="Request something new"
          description="Tell us what you'd like and attach anything that helps. It reaches the team straight away, and their reply lands in Messages."
          size="lg"
        >
          <MessageComposer
            action={startThreadAction}
            projects={projects}
            submitLabel="Send request"
            defaultSubject="New request: "
            subjectLabel="What do you need?"
            subjectPlaceholder="New request: a banner for the winter sale"
            bodyLabel="Details"
            bodyPlaceholder="What it's for, what you have in mind, examples you like, and when you need it…"
          />
        </Modal>
      ) : null}
      {open === "question" ? (
        <Modal open onClose={close} title="Ask a question" description="The team usually replies within one working day." size="lg">
          <MessageComposer action={startThreadAction} projects={projects} submitLabel="Send message" />
        </Modal>
      ) : null}
      {open === "share" ? (
        <Modal open onClose={close} title="Share a file" description="Send the team a document, image, video or zip of up to 50 MB. They're told as soon as it arrives.">
          <AdminForm
            action={shareFileAction}
            layout="inline"
            submitLabel="Share file"
            secondary={
              <Button type="button" variant="ghost" onClick={close}>
                Cancel
              </Button>
            }
            onSuccess={(result) => {
              if (result.message) toast(result.message);
              close();
            }}
          >
            <ShareFileFields projects={projects} />
          </AdminForm>
        </Modal>
      ) : null}
    </>
  );
}
