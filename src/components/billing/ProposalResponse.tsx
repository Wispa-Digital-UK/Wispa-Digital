"use client";

import { Check, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import { respondToProposalAction } from "@/app/(documents)/proposal/[token]/actions";
import { cn } from "@/lib/utils";
import type { ProposalResponseProps } from "@/types/billing";

const button = "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-semibold transition-colors duration-150 disabled:opacity-60 [&_svg]:size-4";

/** Accept or decline, each confirmed once, with an optional note for the team. */
export function ProposalResponse({ token, total }: ProposalResponseProps) {
  const [state, dispatch, pending] = useActionState(respondToProposalAction.bind(null, token), null);
  const [choice, setChoice] = useState<"accept" | "reject" | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  if (state?.ok) {
    return (
      <p className="rounded-2xl bg-emerald-50 px-5 py-4 text-[15px] font-medium text-emerald-800 ring-1 ring-emerald-200" role="status">
        {state.message}
      </p>
    );
  }

  if (!choice) {
    return (
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => setChoice("accept")} className={cn(button, "bg-[#0e7490] text-white hover:bg-[#155e75]")}>
          <Check aria-hidden="true" /> Accept proposal
        </button>
        <button type="button" onClick={() => setChoice("reject")} className={cn(button, "bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50")}>
          <X aria-hidden="true" /> Decline
        </button>
      </div>
    );
  }

  const accepting = choice === "accept";
  return (
    <form action={dispatch} className="grid gap-4 rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200">
      <input type="hidden" name="decision" value={choice} />
      <p className="text-[15px] font-semibold text-slate-950">
        {accepting ? `Accept this proposal for ${total}?` : "Decline this proposal?"}
      </p>
      <div className="grid gap-1.5">
        <label htmlFor="response-note" className="text-sm font-medium text-slate-700">
          {accepting ? "Anything we should know? (optional)" : "Could you tell us why? (optional)"}
        </label>
        <textarea
          id="response-note"
          name="note"
          rows={3}
          maxLength={1000}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-[15px] focus:border-[#0e7490] focus:ring-3 focus:ring-[#0e7490]/15 focus:outline-none"
        />
      </div>
      {state && !state.ok ? (
        <p className="text-sm text-red-700" role="alert">
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          className={cn(button, accepting ? "bg-[#0e7490] text-white hover:bg-[#155e75]" : "bg-slate-900 text-white hover:bg-slate-800")}
        >
          {pending ? "Sending…" : accepting ? "Yes, accept" : "Yes, decline"}
        </button>
        <button type="button" onClick={() => setChoice(null)} disabled={pending} className={cn(button, "text-slate-700 hover:bg-slate-100")}>
          Go back
        </button>
      </div>
    </form>
  );
}
