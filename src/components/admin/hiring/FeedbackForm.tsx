"use client";

import { submitFeedbackAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { SelectField, TextareaField } from "@/components/admin/fields";
import { RatingInput } from "@/components/admin/hiring/RatingInput";
import { recommendations } from "@/config/hiring";
import type { FeedbackFormProps } from "@/types/hiring";
import { RECOMMENDATIONS } from "@/types/models/hiring";

/** An interviewer's own feedback: a rating, a recommendation, and what stood out. Saving again updates it. */
export function FeedbackForm({ interviewId, feedback }: FeedbackFormProps) {
  return (
    <AdminForm action={submitFeedbackAction.bind(null, interviewId)} submitLabel={feedback ? "Update feedback" : "Save feedback"} layout="inline">
      <div className="grid gap-4">
        <RatingInput defaultValue={feedback?.rating ?? 0} />
        <SelectField
          name="recommendation"
          label="Recommendation"
          required
          defaultValue={feedback?.recommendation ?? ""}
          emptyLabel="Pick one"
          options={RECOMMENDATIONS.map((value) => ({ value, label: recommendations[value].label }))}
        />
        <TextareaField name="strengths" label="Strengths" defaultValue={feedback?.strengths} rows={4} maxLength={4000} />
        <TextareaField name="concerns" label="Concerns" defaultValue={feedback?.concerns} rows={4} maxLength={4000} />
      </div>
    </AdminForm>
  );
}
