"use client";

import Link from "next/link";
import { AdminForm } from "@/components/admin/AdminForm";
import { EditorLayout } from "@/components/admin/EditorLayout";
import { FormSection } from "@/components/admin/FormSection";
import { RichTextField } from "@/components/admin/RichTextField";
import { SelectField, SlugField, TextareaField, TextField } from "@/components/admin/fields";
import { ScoringLinkCard } from "@/components/admin/scoring/ScoringLinkCard";
import { JobPeopleFields } from "@/components/admin/hiring/JobPeopleFields";
import { JobStatusBadge } from "@/components/admin/hiring/JobStatusBadge";
import { SaveDraftButton } from "@/components/admin/hiring/SaveDraftButton";
import { jobLists } from "@/config/careers";
import { jobStatuses, salaryCurrencies, salaryPeriods } from "@/config/hiring";
import { employmentTypes, workModes } from "@/config/options";
import { MAX_SCREENING_QUESTIONS } from "@/config/screening";
import { formatDate } from "@/lib/dates";
import { labelOptions } from "@/lib/form-fields";
import { hiringPaths } from "@/lib/hiring-links";
import { emptyDoc } from "@/lib/rich-text";
import type { JobOpeningFormProps } from "@/types/hiring";

const LOCATIONS_LIST = "job-location-suggestions";

/**
 * The job editor: the role, its description, lists and application questions in the main column; status, scoring,
 * deadline and pay beside them.
 * A draft is saved with "Save draft" and goes on the Careers page with "Publish"; any other job just saves, and its
 * status changes from the buttons at the top of its page.
 */
export function JobOpeningForm({ action, initial, departments, locations, scoring, staff, team = null, canPublish }: JobOpeningFormProps) {
  const status = initial?.status ?? "draft";
  const offersPublish = status === "draft" && canPublish;
  const submitLabel = offersPublish ? (initial ? "Publish" : "Publish job") : status === "draft" ? "Save draft" : "Save changes";

  return (
    <AdminForm
      action={action}
      submitLabel={submitLabel}
      submitIntent={offersPublish ? "publish" : status === "draft" ? "draft" : "save"}
      secondary={offersPublish ? <SaveDraftButton /> : undefined}
    >
      <EditorLayout
        main={
          <>
            <FormSection title="The role" description="What the job is, where it sits and how people would work.">
              <TextField name="title" label="Job title" required defaultValue={initial?.title} maxLength={120} placeholder="e.g. Senior Frontend Engineer" />
              <SlugField defaultValue={initial?.slug} prefix="/careers/" />
              <div className="grid gap-5 sm:grid-cols-2">
                <SelectField
                  name="departmentId"
                  label="Department"
                  required
                  options={departments}
                  emptyLabel="Pick a department"
                  defaultValue={initial?.departmentId}
                  hint={
                    <>
                      Missing one?{" "}
                      <Link href={hiringPaths.settings} className="font-medium text-accent-700 hover:underline">
                        Add it in Settings
                      </Link>
                    </>
                  }
                />
                <TextField
                  name="positionsCount"
                  label="People wanted"
                  type="number"
                  inputMode="numeric"
                  required
                  defaultValue={initial?.positionsCount ?? 1}
                  hint="How many people you’ll hire for this role."
                />
                <SelectField name="employmentType" label="Employment type" options={employmentTypes} defaultValue={initial?.employmentType ?? "full-time"} />
                <SelectField name="workMode" label="Work arrangement" options={workModes} defaultValue={initial?.workMode ?? "remote"} />
              </div>
              <TextField
                name="location"
                label="Location"
                required
                defaultValue={initial?.location}
                maxLength={80}
                list={LOCATIONS_LIST}
                placeholder="e.g. London, UK"
                hint="For remote roles, where people can work from."
              />
              <datalist id={LOCATIONS_LIST}>
                {locations.map((location) => (
                  <option key={location} value={location} />
                ))}
              </datalist>
            </FormSection>

            <FormSection title="Summary and description" description="The summary is on the job’s card; the description opens its page.">
              <TextareaField name="summary" label="Summary" required rows={3} maxLength={300} defaultValue={initial?.summary} hint="One or two sentences, up to 300 characters." />
              <RichTextField name="body" label="Full description" defaultValue={initial?.body ?? emptyDoc()} minHeight="lg" />
            </FormSection>

            <FormSection title="Role details" description="Each list is a checklist on the job’s page: one item per line, up to 20. Empty lists are hidden.">
              <div className="grid gap-5 lg:grid-cols-2">
                {jobLists.map((list) => (
                  <TextareaField key={list.key} name={list.key} label={list.title} rows={6} defaultValue={initial?.[list.key].join("\n")} hint={list.hint} />
                ))}
              </div>
            </FormSection>

            <FormSection title="Application questions" description="Optional. Asked on this job’s application form, on the site. Applicants have to answer each one.">
              <TextareaField
                name="screeningQuestions"
                label="Questions"
                rows={4}
                defaultValue={initial?.screeningQuestions.join("\n")}
                hint={`One per line, up to ${MAX_SCREENING_QUESTIONS}, e.g. How many Shopify stores have you launched?`}
              />
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Publishing">
              <div className="rounded-xl bg-ink-950/[0.03] p-3.5 ring-1 ring-ink-950/[0.06] ring-inset">
                <JobStatusBadge status={status} />
                <p className="mt-2 text-[13px] leading-5 text-ink-600">
                  {initial ? jobStatuses[status].hint : "Saved as a draft until you publish it. Drafts never show on the site."}
                </p>
                {initial?.publishedAt || initial?.closedAt ? (
                  <dl className="mt-3 space-y-1 text-xs text-ink-500">
                    {initial.publishedAt ? (
                      <div className="flex justify-between gap-3">
                        <dt>First published</dt>
                        <dd className="text-ink-800 tabular-nums">{formatDate(initial.publishedAt)}</dd>
                      </div>
                    ) : null}
                    {initial.closedAt ? (
                      <div className="flex justify-between gap-3">
                        <dt>Closed</dt>
                        <dd className="text-ink-800 tabular-nums">{formatDate(initial.closedAt)}</dd>
                      </div>
                    ) : null}
                  </dl>
                ) : null}
              </div>
              <TextField
                name="closesAt"
                label="Application deadline"
                type="date"
                defaultValue={initial?.closesAt}
                hint="Optional. The job leaves the Careers page after this day and stops taking applications."
              />
            </FormSection>

            <JobPeopleFields staff={staff} team={team} />

            <ScoringLinkCard jobId={initial?.id ?? null} scoring={scoring} />

            <FormSection title="Pay" description="Optional, in whole numbers.">
              <div className="grid grid-cols-2 gap-3">
                <SelectField name="salaryCurrency" label="Currency" options={labelOptions(salaryCurrencies)} defaultValue={initial?.salaryCurrency ?? "GBP"} />
                <SelectField name="salaryPeriod" label="Paid" options={labelOptions(salaryPeriods)} defaultValue={initial?.salaryPeriod ?? "year"} />
                <TextField name="salaryMin" label="From" inputMode="numeric" defaultValue={initial?.salaryMin} placeholder="45000" />
                <TextField name="salaryMax" label="To" inputMode="numeric" defaultValue={initial?.salaryMax} placeholder="60000" />
              </div>
              <TextField
                name="salaryRange"
                label="Shown on the site as"
                defaultValue={initial?.salaryRange}
                maxLength={80}
                placeholder="e.g. £55k–£70k + bonus"
                hint="Leave empty to show the range above."
              />
            </FormSection>
          </>
        }
      />
    </AdminForm>
  );
}
