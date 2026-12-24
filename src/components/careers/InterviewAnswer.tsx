"use client";

import { Check, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { answerInterviewAction } from "@/app/(documents)/interview/[token]/actions";
import { cn } from "@/lib/utils";
import type { InterviewAnswerProps } from "@/types/hiring";

const button = "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-semibold transition-colors duration-150 disabled:opacity-60 [&_svg]:size-4";

/** Confirm the interview or ask for another time. Either can be changed until it starts. */
export function InterviewAnswer({ token, confirmation }: InterviewAnswerProps) {
  const [state, dispatch, pending] = useActionState(answerInterviewAction.bind(null, token), null);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={dispatch} className="grid gap-4">
      {state?.ok ? (
        <p className="rounded-2xl bg-emerald-50 px-5 py-4 text-[15px] font-medium text-emerald-800 ring-1 ring-emerald-200" role="status">
          {state.message}
        </p>
      ) : confirmation === "confirmed" ? (
        <p className="text-[15px] text-slate-700">You’ve confirmed this interview. If you can no longer make it, let us know below.</p>
      ) : confirmation === "declined" ? (
        <p className="text-[15px] text-slate-700">You asked for another time. The team will be in touch; you can still confirm this one if it works after all.</p>
      ) : (
        <p className="text-[15px] text-slate-700">Can you make it? Let us know with one click.</p>
      )}
      {state && !state.ok ? (
        <p className="text-sm text-red-700" role="alert">
          {state.message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-3">
        {confirmation !== "confirmed" ? (
          <button type="submit" name="answer" value="confirmed" disabled={pending} className={cn(button, "bg-[#0e7490] text-white hover:bg-[#155e75]")}>
            <Check aria-hidden="true" /> {pending ? "Sending…" : "I’ll be there"}
          </button>
        ) : null}
        {confirmation !== "declined" ? (
          <button type="submit" name="answer" value="declined" disabled={pending} className={cn(button, "bg-white text-slate-900 ring-1 ring-slate-300 hover:bg-slate-100")}>
            <RefreshCw aria-hidden="true" /> I need another time
          </button>
        ) : null}
      </div>
    </form>
  );
}
