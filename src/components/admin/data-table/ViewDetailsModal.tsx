"use client";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { ViewDetailsModalProps } from "@/types/admin";

/** A record's details in a read-only dialog: Esc, the backdrop, the header's × and Close all dismiss it. */
export function ViewDetailsModal({ open, onClose, title, description, actions, icon, eyebrow, children }: ViewDetailsModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      icon={icon}
      eyebrow={eyebrow}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {actions}
        </>
      }
    >
      <div className="space-y-6">{children}</div>
    </Modal>
  );
}
