"use client";

import { useEffect } from "react";
import { recordProposalViewAction } from "@/app/(documents)/proposal/[token]/actions";
import type { ProposalViewBeaconProps } from "@/types/billing";

/** Tells the team the proposal was opened, from the browser only: link previews and mail scanners don't run it. */
export function ProposalViewBeacon({ token }: ProposalViewBeaconProps) {
  useEffect(() => {
    void recordProposalViewAction(token);
  }, [token]);
  return null;
}
