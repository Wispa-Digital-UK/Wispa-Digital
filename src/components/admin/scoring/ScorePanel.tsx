import { MoreOptions } from "@/components/admin/MoreOptions";
import { CategoryBars } from "@/components/admin/scoring/CategoryBars";
import { FactsForm } from "@/components/admin/scoring/FactsForm";
import { SkillFindingList } from "@/components/admin/scoring/SkillFindingList";
import { StoryList } from "@/components/admin/scoring/StoryList";
import { headlineOf, storyOf } from "@/lib/cv-score";
import { plural } from "@/lib/text";
import type { ScorePanelProps } from "@/types/scoring";

const heading = "mb-2.5 text-[11px] font-semibold tracking-[0.1em] text-ink-500 uppercase";

/** A score in words: summary, strengths, gaps and concerns, then facts to check, with how it adds up folded away. */
export function ScorePanel({ applicationId, scored, toConfirm, canEdit }: ScorePanelProps) {
  const { result, setup, total, suggestion } = scored;
  if (!result.readable) return <p className="text-sm leading-6 text-ink-700">{result.problem ?? "The CV could not be read."}</p>;
  const story = storyOf(setup, result, suggestion, total);
  const { unclear } = result;
  const checkNow = canEdit && (unclear.length > 0 || toConfirm);
  const facts = <FactsForm key={JSON.stringify(result.facts)} applicationId={applicationId} result={result} setup={setup} />;
  return (
    <div className="grid gap-5">
      <p className="text-sm leading-6 text-ink-800">{headlineOf(result)}</p>
      <StoryList title="Strengths" items={story.strengths} tone="good" empty="No category stands out." />
      <StoryList title="Gaps" items={story.gaps} tone="gap" empty="Every skill the job marks was found." />
      <StoryList title="Concerns" items={story.concerns} tone="concern" empty="None." />

      {checkNow ? (
        <section aria-labelledby={`facts-${applicationId}`} className="rounded-2xl p-4 ring-1 ring-line ring-inset sm:p-5">
          <h4 id={`facts-${applicationId}`} className="text-sm font-semibold text-ink-950">
            {unclear.length ? `Please check ${plural(unclear.length, "fact")}` : "Please check this CV"}
          </h4>
          <p className="mt-1 mb-4 text-[13px] leading-5 text-ink-600">Open the CV, correct what is wrong or missing, and save. The score updates at once.</p>
          {facts}
        </section>
      ) : null}

      <MoreOptions label="See details" className="grid gap-6">
        <div>
          <h4 className={heading}>Points</h4>
          <CategoryBars categories={result.categories} />
        </div>
        <SkillFindingList skills={result.categories.map((category) => ({ category, skills: result.skills.filter((skill) => skill.category === category.key) })).filter((group) => group.skills.length > 0)} />
        {canEdit && !checkNow ? (
          <div>
            <h4 className={heading}>Projects, work and study</h4>
            {facts}
          </div>
        ) : null}
      </MoreOptions>
    </div>
  );
}
