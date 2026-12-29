import { SlidersHorizontal } from "lucide-react";
import { FormSection } from "@/components/admin/FormSection";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/LinkButton";
import { jobScoringHref } from "@/lib/hiring-links";
import type { ScoringLinkCardProps } from "@/types/scoring";

/** On the job's page: whether its scoring setup is in use, and the way to it. */
export function ScoringLinkCard({ jobId, scoring }: ScoringLinkCardProps) {
  if (!jobId || !scoring) {
    return (
      <FormSection title="Scoring setup">
        <p className="text-[13px] leading-5 text-ink-600">Save the job first. Then you can set how its CVs are scored.</p>
      </FormSection>
    );
  }
  const inUse = scoring.version > 0;
  return (
    <FormSection title="Scoring setup">
      <div className="grid justify-items-start gap-3">
        <Badge tone={inUse ? "success" : "warning"}>{inUse ? "In use" : "Not approved yet"}</Badge>
        <p className="text-[13px] leading-5 text-ink-600">
          {inUse
            ? `${scoring.checking ? "New CVs are scored as they come in." : "The automatic check is switched off."}${scoring.draft ? " There are changes waiting for approval." : ""}`
            : "Share 100 points between the skills this job needs. CVs are scored once you approve it."}
        </p>
        <LinkButton href={jobScoringHref(jobId)} variant="secondary" size="sm">
          <SlidersHorizontal aria-hidden="true" /> {inUse || scoring.draft ? "Open scoring setup" : "Set up scoring"}
        </LinkButton>
      </div>
    </FormSection>
  );
}
