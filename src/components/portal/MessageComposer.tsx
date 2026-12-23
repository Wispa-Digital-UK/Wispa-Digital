"use client";

import { Loader2, RotateCw, Send } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { AdminFormStatus } from "@/components/admin/AdminFormStatus";
import { AdminFormContext } from "@/components/admin/admin-form-context";
import { SelectField, TextareaField, TextField } from "@/components/admin/fields";
import { Button } from "@/components/ui/Button";
import { ATTACHMENT_RULES } from "@/config/options";
import { useToast } from "@/hooks/useToast";
import { fileProblem } from "@/lib/file-check";
import { uploadPortalAttachment } from "@/lib/portal-upload";
import type { ActionState } from "@/types/actions";
import type { MessageComposerProps } from "@/types/portal";
import { FilePicker } from "./FilePicker";

/**
 * Writes a message, with files. Files go straight to private storage first (one-time URLs), then the message
 * is sent with where they landed; the server checks each one arrived in this client's folder. When a file can't
 * go, the message stays as typed and can be sent again, or sent without the files.
 */
export function MessageComposer({
  action,
  projects,
  submitLabel,
  resetOnSuccess = false,
  defaultSubject,
  subjectLabel = "Subject",
  subjectPlaceholder = "What's it about?",
  bodyLabel,
  bodyPlaceholder = "Write your message…",
}: MessageComposerProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const withoutFiles = useRef(false);
  const toast = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(async (previous, formData) => {
    const result = await action(previous, formData);
    if (result.ok) {
      if (result.message) toast(result.message);
      if (resetOnSuccess) {
        formRef.current?.reset();
        setFiles([]);
      }
    }
    return result;
  }, null);

  useEffect(() => {
    // Move focus to the first invalid control so keyboard users land on it.
    if (state && !state.ok && state.fieldErrors) formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
  }, [state]);

  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const busy = pending || uploading;
  const fileError = problem ?? errors.attachments?.[0];

  const sendWithoutFiles = () => {
    withoutFiles.current = true;
    setFiles([]);
    formRef.current?.requestSubmit();
  };

  return (
    <AdminFormContext value={{ errors, pending: busy }}>
      <form
        ref={formRef}
        noValidate
        className="space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          const sending = withoutFiles.current ? [] : files;
          withoutFiles.current = false;
          setFailed(false);
          const refused = sending.map((file) => fileProblem(file, ATTACHMENT_RULES)).find(Boolean);
          if (refused) {
            setProblem(refused);
            return;
          }
          setProblem(null);
          if (sending.length) {
            setUploading(true);
            try {
              formData.set("attachments", JSON.stringify(await Promise.all(sending.map(uploadPortalAttachment))));
            } catch (error) {
              setProblem(`${error instanceof Error ? error.message : "A file didn't upload."} Your message is still here.`);
              setFailed(true);
              return;
            } finally {
              setUploading(false);
            }
          } else {
            formData.set("attachments", "[]");
          }
          startTransition(() => dispatch(formData));
        }}
      >
        {projects ? (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <TextField name="subject" label={subjectLabel} required maxLength={160} placeholder={subjectPlaceholder} defaultValue={defaultSubject} />
            <SelectField name="projectId" label="Project" emptyLabel="Choose a project" options={projects} required defaultValue={projects.length === 1 ? projects[0].value : undefined} />
          </div>
        ) : null}
        <TextareaField name="body" label={bodyLabel ?? (projects ? "Message" : "Reply")} required rows={projects ? 6 : 4} maxLength={5000} placeholder={bodyPlaceholder} />
        <FilePicker
          files={files}
          onChange={(next) => {
            setFiles(next);
            setProblem(null);
            setFailed(false);
          }}
          disabled={busy}
          error={fileError}
        />
        {fileError && files.length && !busy ? (
          <div className="flex flex-wrap gap-2">
            {failed ? (
              <Button type="submit" variant="secondary" size="sm">
                <RotateCw aria-hidden="true" /> Try again
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={sendWithoutFiles}>
              Send without the {files.length === 1 ? "file" : "files"}
            </Button>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-3">
          <AdminFormStatus state={state?.ok ? null : state} />
          <Button type="submit" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
            {uploading ? "Uploading…" : pending ? "Sending…" : submitLabel}
          </Button>
        </div>
      </form>
    </AdminFormContext>
  );
}
