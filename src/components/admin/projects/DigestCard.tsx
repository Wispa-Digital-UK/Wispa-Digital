import { Send } from "lucide-react";
import { sendDigestAction } from "@/app/admin/(shell)/projects/actions";
import { ActionButton } from "@/components/admin/row-actions";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { DigestCardProps } from "@/types/admin";

/** What the progress digest will say, and who it goes to, with the button that sends it. */
export function DigestCard({ projectId, preview, canSend }: DigestCardProps) {
  return (
    <Card>
      <CardHeader
        title="Progress digest"
        description={preview.to ? `Goes to ${preview.to.name} <${preview.to.email}>.` : "Add a main contact with an email, or a billing email on the client, to send it."}
      />
      <CardBody className="grid gap-4">
        <div className="rounded-xl bg-ink-50/70 px-4 py-3 ring-1 ring-line ring-inset">
          <p className="text-[13px] font-medium text-ink-900">{preview.subject}</p>
          <pre className="mt-2 max-h-72 overflow-y-auto font-sans text-[13px] leading-6 whitespace-pre-wrap text-ink-600">{preview.text}</pre>
        </div>
        {canSend && preview.to ? (
          <ActionButton
            action={sendDigestAction.bind(null, projectId)}
            variant="primary"
            size="md"
            className="justify-self-start"
            confirm={{ title: "Send the progress digest?", body: `It’s emailed to ${preview.to.email} and kept on the Emails tab.`, confirmLabel: "Send" }}
          >
            <Send aria-hidden="true" /> Send progress digest
          </ActionButton>
        ) : null}
      </CardBody>
    </Card>
  );
}
