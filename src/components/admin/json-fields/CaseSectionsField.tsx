"use client";

import { useState } from "react";
import { DragNote } from "@/components/admin/DragNote";
import { MAX_CASE_SECTIONS } from "@/config/case-sections";
import { useDragOrder } from "@/hooks/useDragOrder";
import { useFieldError } from "@/hooks/useFieldError";
import { moveItem } from "@/lib/array";
import { blankCaseSection, padNumber } from "@/lib/case-sections";
import { textValue } from "@/lib/page-content";
import type { CaseSectionsFieldProps } from "@/types/admin";
import type { CaseSectionDraft } from "@/types/case-sections";
import type { ContentValues } from "@/types/forms";
import { CaseSectionAddMenu } from "./CaseSectionAddMenu";
import { CaseSectionCard } from "./CaseSectionCard";

const toDraft = (section: CaseSectionsFieldProps["defaultValue"][number]): CaseSectionDraft => ({
  id: section.id,
  type: section.type,
  settings: section.settings as unknown as ContentValues,
  hidden: section.hidden,
});

/**
 * The case study page's chapters: add one by type, fill it in, reorder or remove it. Values post as JSON in a
 * hidden input and are validated on the server against the same field specs the editor is drawn from.
 */
export function CaseSectionsField({ name, label, hint, className, defaultValue }: CaseSectionsFieldProps) {
  const [sections, setSections] = useState(() => defaultValue.map(toDraft));
  const [created, setCreated] = useState<string | null>(null);
  const error = useFieldError(name);
  const { listRef, handle, note } = useDragOrder<HTMLOListElement>({
    onMove: (from, to) => setSections((current) => moveItem(current, from, to - from)),
  });

  // A chapter with a heading starts a new number; one without continues the chapter above it.
  let count = 0;
  const numbers = sections.map((section, index) => (index === 0 || textValue(section.settings.title).trim() ? padNumber(++count) : null));

  return (
    <fieldset className={className}>
      <legend className="text-[13px] font-medium text-ink-800">{label}</legend>
      {hint ? <p className="mt-0.5 text-[13px] text-ink-500">{hint}</p> : null}

      {sections.length ? (
        <ol ref={listRef} className="mt-3 space-y-3">
          {sections.map((section, index) => (
            <li key={section.id}>
              <CaseSectionCard
                path={`${name}.${index}`}
                section={section}
                n={numbers[index]}
                handle={handle(index, textValue(section.settings.title).replace(/\*/g, "").trim() || `Chapter ${index + 1}`)}
                defaultOpen={section.id === created}
                onChange={(next) => setSections((current) => current.map((s, i) => (i === index ? next : s)))}
                onRemove={() => setSections((current) => current.filter((_, i) => i !== index))}
              />
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 rounded-card border border-dashed border-ink-200 px-4 py-6 text-center text-[13px] text-ink-500">
          No chapters yet. The page shows the hero, what we made and the contact band until you add some.
        </p>
      )}

      <DragNote {...note} />
      <div className="mt-3">
        <CaseSectionAddMenu
          disabled={sections.length >= MAX_CASE_SECTIONS}
          onAdd={(type) => {
            const section = blankCaseSection(type);
            setCreated(section.id);
            setSections((current) => [...current, section]);
          }}
        />
      </div>
      {error ? (
        <p className="mt-1.5 text-[13px] text-danger-600" role="alert">
          {error}
        </p>
      ) : null}
      <input type="hidden" name={name} value={JSON.stringify(sections)} />
    </fieldset>
  );
}
