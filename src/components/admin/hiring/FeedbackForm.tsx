"use client";

import { submitFeedbackAction } from "@/app/admin/(shell)/hiring/interviews/actions";
import { AdminForm } from "@/components/admin/AdminForm";
import { TextareaField } from "@/components/admin/fields";
import { RatingInput } from "@/components/admin/hiring/RatingInput";
import { RecommendationInput } from "@/components/admin/hiring/RecommendationInput";
import { feedbackRatings } from "@/config/hiring";
import { feedbackComments } from "@/lib/feedback";
import type { FeedbackFormProps } from "@/types/hiring";
import { FEEDBACK_RATINGS } from "@/types/models/hiring";

/** An interviewer's own feedback: three ratings, one recommendation and one box for comments. Saving again updates it. */
export function FeedbackForm({ interviewId, feedback }: FeedbackFormProps) {
  return (
    <AdminForm action={submitFeedbackAction.bind(null, interviewId)} submitLabel={feedback ? "Update feedback" : "Save feedback"} layout="inline">
      <div className="grid gap-5">
        {FEEDBACK_RATINGS.map((name) => (
          <RatingInput key={name} name={name} label={feedbackRatings[name]} defaultValue={feedback?.ratings?.[name] ?? null} />
        ))}
        <RecommendationInput defaultValue={feedback?.recommendation ?? null} />
        <TextareaField name="comments" label="Comments" defaultValue={feedback ? feedbackComments(feedback) : null} rows={4} maxLength={8000} />
      </div>
    </AdminForm>
  );
}
