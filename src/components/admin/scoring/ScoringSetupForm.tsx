"use client";

import { GraduationCap, Hammer, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useReducer, useState, useTransition } from "react";
import { approveScoringAction, discardScoringAction, saveScoringAction } from "@/app/admin/(shell)/hiring/jobs/[id]/scoring/actions";
import { DragNote } from "@/components/admin/DragNote";
import { FormSection } from "@/components/admin/FormSection";
import { MoreOptions } from "@/components/admin/MoreOptions";
import { ActionButton } from "@/components/admin/row-actions";
import { ApproveScoringDialog } from "@/components/admin/scoring/ApproveScoringDialog";
import { CheckSwitch } from "@/components/admin/scoring/CheckSwitch";
import { PointsTotal } from "@/components/admin/scoring/PointsTotal";
import { ScoringCategoryCard } from "@/components/admin/scoring/ScoringCategoryCard";
import { ScoringLimits } from "@/components/admin/scoring/ScoringLimits";
import { SetupStart } from "@/components/admin/scoring/SetupStart";
import { MatchNotice } from "@/components/admin/screening/MatchNotice";
import { Button } from "@/components/ui/Button";
import { LocalTime } from "@/components/ui/LocalTime";
import { MAX_CATEGORIES, TOTAL_POINTS } from "@/config/scoring";
import { useDragOrder } from "@/hooks/useDragOrder";
import { useToast } from "@/hooks/useToast";
import { changeSetup, pointsUsed, sameSetup, setupProblems } from "@/lib/scoring-setup";
import type { ActionResult } from "@/types/actions";
import type { ScoringSetup } from "@/types/models/scoring";
import type { ScoringSetupFormProps } from "@/types/scoring";

/**
 * A job's scoring setup. HR edits it here, saves it as a draft at any point, and approves it once the points add up:
 * only then are CVs scored with it.
 */
export function ScoringSetupForm({ jobId, scoring, others }: ScoringSetupFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [setup, change] = useReducer(changeSetup, scoring.setup);
  const [saved, setSaved] = useState(scoring.setup);
  // Counts the times a whole setup was copied in, so the boxes start again from its values.
  const [round, setRound] = useState(0);
  const [asking, setAsking] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const { listRef, handle, note } = useDragOrder<HTMLDivElement>({
    disabled: pending,
    onMove: (from, to) => change({ type: "move-category", key: setup.categories[from].key, by: to - from }),
  });

  const problems = setupProblems(setup);
  // Said away from its category here, so the category is named.
  const at = setup.categories.find((category) => category.key === problems[0]?.category)?.name.trim();
  const firstProblem = problems.length ? `${at ? `${at}: ` : ""}${problems[0].message}` : null;
  const used = pointsUsed(setup);
  const unsaved = !sameSetup(setup, saved);
  const empty = setup.categories.every((category) => category.skills.length === 0);
  const inUse = scoring.version > 0;
  const has = (from: "evidence" | "education") => setup.categories.some((category) => category.from === from);
  const full = setup.categories.length >= MAX_CATEGORIES;

  const send = (action: (jobId: string, setup: ScoringSetup) => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await action(jobId, setup);
      startTransition(() => {
        setAsking(false);
        setErrors(result.ok ? [] : [...new Set(Object.values(result.fieldErrors ?? {}).flatMap((messages) => messages ?? []))]);
        if (result.ok) setSaved(setup);
      });
      toast(result.message ?? "Saved.", result.ok ? "success" : "error");
      if (result.ok) router.refresh();
    });

  return (
    <div className="grid gap-5">
      {inUse ? (
        <FormSection title="In use">
          <p className="text-sm text-ink-600">
            Approved{scoring.approvedByName ? ` by ${scoring.approvedByName}` : ""}
            {scoring.approvedAt ? (
              <>
                , <LocalTime value={scoring.approvedAt} />
              </>
            ) : null}
            .{scoring.draft ? " The page shows changes that aren’t approved yet." : ""}
          </p>
          <CheckSwitch jobId={jobId} checking={scoring.checking} />
        </FormSection>
      ) : (
        <MatchNotice tone="info">
          {scoring.fromOld
            ? "This draft was made from the job’s earlier skills. None is a must-have yet: tick “Must have” only for the ones nobody could do this job without. Then look over the points and approve it. Until then CVs keep their old score."
            : "CVs for this job are scored once you approve a setup."}
        </MatchNotice>
      )}

      <FormSection title="Start from another setup">
        <MoreOptions label="Copy a template or another job" open={empty}>
          <SetupStart
            others={others}
            disabled={pending}
            onUse={(next) => {
              change({ type: "replace", setup: next });
              setRound((count) => count + 1);
            }}
          />
        </MoreOptions>
      </FormSection>

      <ScoringLimits key={`limits-${round}`} setup={setup} change={change} disabled={pending} />

      <section aria-labelledby="scoring-categories" className="grid gap-4">
        <div>
          <h2 id="scoring-categories" className="text-lg">
            Categories
          </h2>
          <p className="mt-1 text-sm text-ink-500">Share 100 points between them, then each one’s points between its skills. Reports show them in this order: drag one to move it.</p>
        </div>
        <div ref={listRef} className="grid gap-4">
          {setup.categories.map((category, index) => (
            <ScoringCategoryCard
              key={`${category.key}-${round}`}
              category={category}
              setup={setup}
              problems={problems.filter((problem) => problem.category === category.key).map((problem) => problem.message)}
              handle={handle(index, category.name || "Category")}
              change={change}
              disabled={pending}
            />
          ))}
        </div>
        <DragNote {...note} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" size="sm" disabled={pending || full} onClick={() => change({ type: "add-category", from: "skills" })}>
            <Plus aria-hidden="true" /> Add a skills category
          </Button>
          {has("evidence") ? null : (
            <Button type="button" variant="secondary" size="sm" disabled={pending || full} onClick={() => change({ type: "add-category", from: "evidence" })}>
              <Hammer aria-hidden="true" /> Add projects and work
            </Button>
          )}
          {has("education") ? null : (
            <Button type="button" variant="secondary" size="sm" disabled={pending || full} onClick={() => change({ type: "add-category", from: "education" })}>
              <GraduationCap aria-hidden="true" /> Add education
            </Button>
          )}
        </div>
        <p className="text-[13px] leading-5 text-ink-500">
          Leave out anything about age, gender, race, religion, nationality, disability, family or looks. They can’t be part of a hiring decision.
        </p>
      </section>

      {errors.length ? (
        <ul role="alert" className="grid gap-1 rounded-xl bg-danger-50 px-4 py-3 text-sm text-danger-600">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-card border border-line bg-card/90 py-2.5 pr-2.5 pl-4 shadow-lift backdrop-blur-md sm:bottom-6">
        <div className="mr-auto grid gap-0.5">
          <PointsTotal used={used} of={TOTAL_POINTS} />
          <span className="text-xs text-ink-500">
            {firstProblem && used === TOTAL_POINTS ? firstProblem : unsaved ? "Changes not saved yet" : scoring.draft ? "Draft saved, not approved" : inUse ? "This is the setup in use" : "Not saved yet"}
          </span>
        </div>
        {scoring.draft ? (
          <ActionButton
            action={discardScoringAction.bind(null, jobId)}
            variant="ghost"
            size="md"
            confirm={{ title: "Discard the draft?", body: inUse ? "The page goes back to the setup in use." : "What you have set up here is lost.", confirmLabel: "Discard" }}
          >
            Discard draft
          </ActionButton>
        ) : null}
        <Button type="button" variant="secondary" disabled={pending} onClick={() => send(saveScoringAction)}>
          Save draft
        </Button>
        <Button type="button" disabled={pending || problems.length > 0} onClick={() => setAsking(true)}>
          Approve scoring
        </Button>
      </div>

      {asking ? <ApproveScoringDialog jobId={jobId} setup={setup} pending={pending} onCancel={() => setAsking(false)} onApprove={() => send(approveScoringAction)} /> : null}
    </div>
  );
}
