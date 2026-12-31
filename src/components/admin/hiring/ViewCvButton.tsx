"use client";

import { ExternalLink, Eye, FileText } from "lucide-react";
import { useState, useTransition } from "react";
import { viewCvAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { CvDownloadButton } from "@/components/admin/hiring/CvDownloadButton";
import { CvPage } from "@/components/admin/hiring/CvPage";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/hooks/useToast";
import { buttonClasses, tableActionClasses } from "@/lib/ui-classes";
import type { CvView, ViewCvButtonProps } from "@/types/hiring";

/** Opens the CV over the page, to read without downloading it. It is asked for on each click, as its link is short-lived. */
export function ViewCvButton({ applicationId, name, filename, compact = false, className }: ViewCvButtonProps) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<CvView | null>(null);
  const [pending, startTransition] = useTransition();

  const show = () => {
    setView(null);
    setOpen(true);
    startTransition(async () => {
      const result = await viewCvAction(applicationId);
      if (result.ok && result.data) return setView(result.data);
      setOpen(false);
      toast(result.ok ? "The CV couldn’t be opened." : result.message, "error");
    });
  };

  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={show}
        aria-label={compact ? `View ${name}’s CV` : undefined}
        title={compact ? "View CV" : undefined}
        className={className ?? (compact ? tableActionClasses() : buttonClasses("secondary", "sm"))}
      >
        {compact ? <FileText aria-hidden="true" /> : <><Eye aria-hidden="true" /> View CV</>}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`${name}’s CV`}
        description={filename ?? undefined}
        size="xl"
        footer={
          <>
            {view?.kind === "pdf" ? (
              <a href={view.url} target="_blank" rel="noopener noreferrer" className={buttonClasses("secondary", "sm")}>
                <ExternalLink aria-hidden="true" /> Open in a new tab
              </a>
            ) : null}
            <CvDownloadButton applicationId={applicationId} filename={filename} />
          </>
        }
      >
        <CvPage view={view} name={name} />
      </Modal>
    </>
  );
}
