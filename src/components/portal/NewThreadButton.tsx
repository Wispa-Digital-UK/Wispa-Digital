"use client";

import { MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { startThreadAction } from "@/app/portal/(app)/messages/actions";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { NewThreadButtonProps } from "@/types/portal";
import { MessageComposer } from "./MessageComposer";

/** Opens a dialog to start a conversation about one project; once sent, the conversation's own page opens. */
export function NewThreadButton({ projects }: NewThreadButtonProps) {
  const [open, setOpen] = useState(false);
  if (!projects.length) return null;
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <MessageSquarePlus aria-hidden="true" /> New message
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="New message" description="The team usually replies within one working day." size="lg">
        <MessageComposer action={startThreadAction} projects={projects} submitLabel="Send message" />
      </Modal>
    </>
  );
}
