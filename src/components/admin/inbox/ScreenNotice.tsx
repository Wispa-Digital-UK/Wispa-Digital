import { Inbox, ShieldAlert } from "lucide-react";
import { setEnquiryStatusAction } from "@/app/admin/(shell)/enquiries/actions";
import { ActionButton } from "@/components/admin/row-actions";
import type { ScreenNoticeProps } from "@/types/admin";

/** Why an enquiry was filed as a sales pitch, and the way back to the inbox if the screen got it wrong. */
export function ScreenNotice({ enquiryId, note, canEdit }: ScreenNoticeProps) {
  return (
    <div className="flex flex-wrap items-start gap-x-4 gap-y-3 rounded-2xl bg-warning-50 px-5 py-4 ring-1 ring-warning-600/20 ring-inset">
      <ShieldAlert className="mt-0.5 size-5 shrink-0 text-warning-600" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-warning-700">Filed as a sales pitch</p>
        <p className="mt-0.5 text-[13px] leading-5 text-ink-700">It reads like outreach from a freelancer or agency, so nobody was notified and no auto-reply went.</p>
        <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label="What the screen noticed">
          {note.split(" · ").map((sign) => (
            <li key={sign} className="rounded-full bg-card px-2.5 py-0.5 text-xs text-ink-700 ring-1 ring-warning-600/20 ring-inset">
              {sign}
            </li>
          ))}
        </ul>
      </div>
      {canEdit ? (
        <ActionButton action={setEnquiryStatusAction.bind(null, enquiryId, "new")} variant="secondary" size="sm">
          <Inbox aria-hidden="true" /> Not a pitch, move to inbox
        </ActionButton>
      ) : null}
    </div>
  );
}
