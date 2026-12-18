"use client";

import { Send } from "lucide-react";
import { useState, useTransition } from "react";
import { resendInviteAction } from "@/app/admin/(shell)/users/actions";
import { InviteLink } from "@/components/admin/users/InviteLink";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import type { ResendInviteButtonProps } from "@/types/admin";
import type { InviteResult } from "@/types/services";

/** Issues a fresh invite link (the old one stops working) and emails it, or shows it to copy. */
export function ResendInviteButton({ userId, name, action = resendInviteAction, label = "Resend invite" }: ResendInviteButtonProps) {
  const toast = useToast();
  const [invite, setInvite] = useState<InviteResult | null>(null);
  const [pending, startTransition] = useTransition();

  const resend = () =>
    startTransition(async () => {
      const result = await action(userId);
      if (!result.ok) {
        toast(result.message, "error");
        return;
      }
      if (result.data?.emailed) toast(result.message ?? "Invite sent.", "success");
      else setInvite(result.data ?? null);
    });

  return (
    <>
      <Button size="sm" variant="secondary" disabled={pending} onClick={resend}>
        <Send aria-hidden="true" /> {pending ? "Sending…" : label}
      </Button>
      <Modal open={invite !== null} onClose={() => setInvite(null)} title={`New link for ${name}`} description="Their previous link no longer works.">
        {invite ? <InviteLink invite={invite} /> : null}
      </Modal>
    </>
  );
}
