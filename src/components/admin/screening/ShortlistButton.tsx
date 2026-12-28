"use client";

import { BookmarkCheck, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useApplicantStage } from "@/hooks/useApplicantStage";

/** The one-click way from New into Shortlisted. It stays in its place afterwards, saying so, with nothing left to press. */
export function ShortlistButton() {
  const { status, pending, move } = useApplicantStage();
  if (status !== "new" && status !== "shortlisted") return null;
  const done = status === "shortlisted";
  const Icon = done ? Check : BookmarkCheck;
  return (
    <Button
      size="sm"
      variant={done ? "secondary" : "primary"}
      disabled={done || pending}
      aria-busy={pending}
      onClick={() => move("shortlisted", "new")}
      className="min-w-32 disabled:opacity-100"
    >
      <Icon aria-hidden="true" /> {done ? "Shortlisted" : "Shortlist"}
    </Button>
  );
}
