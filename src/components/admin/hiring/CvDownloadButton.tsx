"use client";

import { Download } from "lucide-react";
import { useTransition } from "react";
import { applicantCvLinkAction } from "@/app/admin/(shell)/hiring/applicants/actions";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/hooks/useToast";
import type { CvDownloadButtonProps } from "@/types/hiring";

/** Downloads the CV through a fresh short-lived link, so a page left open for hours still works. */
export function CvDownloadButton({ applicationId, filename }: CvDownloadButtonProps) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      title={filename ?? undefined}
      onClick={() =>
        startTransition(async () => {
          const result = await applicantCvLinkAction(applicationId);
          if (result.ok && result.data) window.location.assign(result.data);
          else toast(result.ok ? "The CV couldn’t be opened." : result.message, "error");
        })
      }
    >
      <Download aria-hidden="true" /> {pending ? "Preparing…" : "Download CV"}
    </Button>
  );
}
