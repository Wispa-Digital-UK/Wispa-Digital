"use client";

import { MessageSquarePlus } from "lucide-react";
import { useState } from "react";
import { startThreadAction } from "@/app/portal/(app)/messages/actions";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { NewThreadButtonProps } from "@/types/portal";
import { MessageComposer } from "./MessageComposer";

/**
 * Opens a dialog to start a conversation about one project; once sent, the conversation's own page opens. As "Ask a
 * question" it starts from a subject, with the project already picked when there is only one.
 */
export function NewThreadButton({ projects, label = "New message", subject, variant = "primary" }: NewThreadButtonProps) {
  const [open, setOpen] = useState(false);
  if (!projects.length) return null;
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}>
        <MessageSquarePlus aria-hidden="true" /> {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={label} description="The team usually replies within one working day." size="lg">
        <MessageComposer action={startThreadAction} projects={projects} submitLabel="Send message" defaultSubject={subject} />
      </Modal>
    </>
  );
}
