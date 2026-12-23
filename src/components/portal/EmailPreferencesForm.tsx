"use client";

import { CalendarDays, MessagesSquare, PackageCheck } from "lucide-react";
import { useId } from "react";
import { updateEmailPreferencesAction } from "@/app/portal/(app)/profile/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { Switch } from "@/components/ui/Switch";
import { useToast } from "@/hooks/useToast";
import type { EmailPreferencesFormProps } from "@/types/portal";

/**
 * Switches for the emails this person gets: replies, work to review and progress, meetings. A kind their login can't
 * use isn't shown, but keeps its setting. The portal's bell shows everything whatever is picked here.
 */
export function EmailPreferencesForm({ emails, canMessage, canMeet }: EmailPreferencesFormProps) {
  const id = useId();
  const toast = useToast();
  const rows = [
    { name: "messages", icon: MessagesSquare, title: "Replies from the team", text: "When someone at Wispa writes to you in Messages.", on: emails.messages, shown: canMessage },
    { name: "progress", icon: PackageCheck, title: "Work to review and progress", text: "When something is ready for your review, and progress updates.", on: emails.progress, shown: true },
    { name: "meetings", icon: CalendarDays, title: "Meetings", text: "When we book, move or cancel a meeting, and a reminder before it.", on: emails.meetings, shown: canMeet },
  ];
  return (
    <AdminForm action={updateEmailPreferencesAction} layout="inline" submitLabel="Save email settings" onSuccess={(result) => result.message && toast(result.message)}>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
        {rows.map(({ name, icon: Icon, title, text, on, shown }) =>
          shown ? (
            <li key={name} className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-ink-50">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent-400/10 text-accent-600 ring-1 ring-accent-400/20 ring-inset" aria-hidden="true">
                <Icon className="size-[18px]" strokeWidth={1.75} />
              </span>
              <label htmlFor={`${id}-${name}`} className="min-w-0 flex-1 cursor-pointer">
                <span className="block text-sm font-medium text-ink-950">{title}</span>
                <span className="block text-xs leading-5 text-ink-500">{text}</span>
              </label>
              <Switch id={`${id}-${name}`} name={name} defaultChecked={on} />
            </li>
          ) : on ? (
            <input key={name} type="hidden" name={name} value="on" />
          ) : null,
        )}
      </ul>
      <p className="mt-3 text-xs leading-5 text-ink-500">
        Your portal&rsquo;s bell shows everything either way. Emails about your account, such as password links, always arrive.
      </p>
    </AdminForm>
  );
}
