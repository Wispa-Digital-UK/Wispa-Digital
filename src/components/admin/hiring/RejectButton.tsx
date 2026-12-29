"use client";

import { UserRoundX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useApplicantStage } from "@/hooks/useApplicantStage";

/** Turns down the applicant around it, after asking why. */
export function RejectButton() {
  const { status, next, pending, move } = useApplicantStage();
  const done = status === "rejected";
  return (
    <Button size="sm" variant="secondary" disabled={!next.includes("rejected") || pending} onClick={() => move("rejected")} className="min-w-28 disabled:opacity-60">
      <UserRoundX aria-hidden="true" /> {done ? "Rejected" : "Reject"}
    </Button>
  );
}
