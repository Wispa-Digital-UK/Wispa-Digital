"use client";

import { useCallback, useMemo } from "react";
import { saveCaseStudyAction } from "@/app/admin/(editor)/work/actions";
import { useDocumentEditor } from "@/hooks/useDocumentEditor";
import { addableCaseSections, caseDocument, caseEditorDefinition, caseSectionLabel, isChapter, newCaseSection, withStandardLayout } from "@/lib/case-document";
import { caseStudyEditorPath, caseStudyPath } from "@/lib/content-paths";
import type { CaseDocument, CaseEditorType, CaseStudyEditorProps } from "@/types/case-editor";
import { CaseSettings } from "./CaseSettings";
import { EditorWorkspace } from "./EditorWorkspace";
import { SectionSettings } from "./SectionSettings";

/** The customizer of one case study: its hero, story, chapters and deliverables, and its own settings. */
export function CaseStudyEditor({ item, links }: CaseStudyEditorProps) {
  const initial = useMemo(() => caseDocument(item), [item]);
  const editor = useDocumentEditor(initial, useCallback((document: CaseDocument) => saveCaseStudyAction(item.id, document), [item.id]));
  const { document, selection, selected, selectedIndex, updateSection } = editor;
  const { sections } = document;
  const liveHref = item.isPublished ? caseStudyPath(item.slug) : null;
  const movable = selected !== null && isChapter(selected);
  const isChapterAt = (index: number) => sections[index] !== undefined && isChapter(sections[index]);

  const addSection = (type: CaseEditorType) => {
    const { section, index } = newCaseSection(type, sections, selectedIndex);
    editor.insertSection(section, index);
  };

  const starter = {
    label: "Use the standard layout",
    hint: "The same chapters as Interior Shop Fitters, with sample text to replace.",
    onUse: () => editor.history.change((doc) => ({ ...doc, sections: withStandardLayout(doc.sections) })),
  };

  return (
    <EditorWorkspace
      editor={editor}
      href={caseStudyEditorPath(item.id)}
      links={links}
      exitHref="/admin/work"
      liveHref={liveHref}
      previewSrc={`/preview/case-study?id=${item.id}`}
      previewTitle={`Preview of the ${item.clientName} case study`}
      settingsLabel="Case study settings"
      entries={sections.map((section) => ({
        id: section.id,
        label: caseSectionLabel(section),
        icon: caseEditorDefinition(section.type).icon,
        hidden: section.hidden,
        locked: !isChapter(section),
      }))}
      addable={addableCaseSections(sections).map((type) => ({ ...caseEditorDefinition(type), type }))}
      onAdd={addSection}
      starter={sections.some(isChapter) ? undefined : starter}
    >
      {selected ? (
        <SectionSettings
          key={selected.id}
          section={selected}
          definition={caseEditorDefinition(selected.type)}
          isFirst={!isChapterAt(selectedIndex - 1)}
          isLast={!isChapterAt(selectedIndex + 1)}
          onChange={(key, value) => updateSection(selected.id, (s) => ({ ...s, settings: { ...s.settings, [key]: value } }), `${selected.id}.${key}`)}
          onToggleHidden={movable ? () => editor.toggleHidden(selected.id) : undefined}
          onMove={movable ? (delta) => editor.moveSection(selected.id, selectedIndex + delta) : undefined}
          onRemove={selected.type === "hero" ? undefined : () => editor.removeSection(selected.id)}
        />
      ) : selection?.kind === "page" ? (
        <CaseSettings
          settings={document.page}
          liveHref={liveHref}
          onChange={(key, value) => editor.history.change((doc) => ({ ...doc, page: { ...doc.page, [key]: value } }), `page.${key}`)}
          onNavigate={editor.navigate}
        />
      ) : null}
    </EditorWorkspace>
  );
}
