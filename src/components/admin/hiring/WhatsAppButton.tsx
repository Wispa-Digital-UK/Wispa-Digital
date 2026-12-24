"use client";

import { MessageCircle } from "lucide-react";
import { useId, useState } from "react";
import { noteWhatsAppAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { buttonClasses } from "@/lib/ui-classes";
import { whatsappHref, whatsappNumber } from "@/lib/whatsapp";
import type { WhatsAppButtonProps } from "@/types/hiring";

/**
 * Starts a WhatsApp chat with a candidate: the number (with its country code worked out) and a message to check
 * first, then the chat opens in WhatsApp Web or the app with the message typed in. It is sent from there, by whoever
 * opened it; the history notes that they did.
 */
export function WhatsAppButton({ applicationId, name, phone, country, message, label = "WhatsApp", variant = "secondary", size = "sm" }: WhatsAppButtonProps) {
  const numberId = useId();
  const messageId = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [text, setText] = useState(message);

  const start = () => {
    const known = whatsappNumber(phone, country);
    setTyped(known ? `+${known}` : phone);
    setText(message);
    setOpen(true);
  };

  const number = whatsappNumber(typed, country);
  const opened = () => {
    setOpen(false);
    // The chat opens in a new tab whatever happens here; this only adds a line to the history.
    void noteWhatsAppAction(applicationId);
  };

  return (
    <>
      <Button variant={variant} size={size} onClick={start}>
        <MessageCircle aria-hidden="true" /> {label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`WhatsApp ${name}`}
        description="Opens in your WhatsApp with this message typed in. Check it there and press send."
        size="md"
      >
        <div className="grid gap-4">
          <FormField
            label="Number"
            htmlFor={numberId}
            hint={number ? `Opens a chat with +${number}.` : undefined}
            error={number ? undefined : "Enter the number with its country code, e.g. +92 300 1234567 or +44 7700 900123."}
          >
            <Input id={numberId} type="tel" value={typed} onChange={(event) => setTyped(event.target.value)} maxLength={40} autoComplete="off" />
          </FormField>
          <FormField label="Message" htmlFor={messageId}>
            <Textarea id={messageId} value={text} onChange={(event) => setText(event.target.value)} rows={7} maxLength={2000} />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {number ? (
              <a href={whatsappHref(number, text)} target="_blank" rel="noopener noreferrer" onClick={opened} className={buttonClasses("primary", "md")}>
                <MessageCircle aria-hidden="true" /> Open WhatsApp
              </a>
            ) : (
              <Button disabled>
                <MessageCircle aria-hidden="true" /> Open WhatsApp
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
