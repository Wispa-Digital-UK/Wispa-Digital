"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { resetPageAction, savePageAction } from "@/app/admin/(editor)/pages/actions";
import { createCaseStudyFromCardAction } from "@/app/admin/(editor)/work/actions";
import { useDocumentEditor } from "@/hooks/useDocumentEditor";
import { sameClient } from "@/lib/case-pages";
import { pageEditorPath } from "@/lib/content-paths";
import { listValue, textValue } from "@/lib/page-content";
import { addableSections, createSection, newSectionId, pageTemplate, sectionDefaults, sectionDefinition } from "@/lib/page-builder";
import type { PageEditorProps } from "@/types/editor";
import type { PageDocument, SectionType } from "@/types/page-builder";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditorWorkspace } from "./EditorWorkspace";
import { PageSettings } from "./PageSettings";
import { SectionSettings } from "./SectionSettings";

/** The customizer of one website page: its sections, their content, and the page's SEO. */
export function PageEditor({ pageKey, initial, links }: PageEditorProps) {
  const editor = useDocumentEditor(initial, useCallback((document: PageDocument) => savePageAction(pageKey, document), [pageKey]));
  const { document, selection, selected, selectedIndex, updateSection } = editor;
  const { sections } = document;
  const { title, path } = pageTemplate(pageKey);

  const addSection = (type: SectionType) =>
    editor.insertSection(createSection(pageKey, type, newSectionId(type, sections)), selected ? selectedIndex + 1 : sections.length);

  // A card whose client has no case study yet: offered as a draft, so every card opens a customizer.
  const router = useRouter();
  const [newClient, setNewClient] = useState<string | null>(null);

  const createCaseStudy = async (client: string) => {
    const cards = sections.filter((s) => s.type === "caseIndex").flatMap((s) => listValue(s.settings.cases));
    const card = cards.find((c) => sameClient(textValue(c.client), client));
    if (!card || !(await editor.save())) return;
    const result = await createCaseStudyFromCardAction(card);
    if (result.ok && result.data) router.push(result.data);
    else editor.notify({ tone: "error", text: result.ok ? "Something went wrong." : result.message });
  };

  return (
    <>
      <EditorWorkspace
        editor={editor}
        href={pageEditorPath(pageKey)}
        links={links}
        exitHref="/admin/pages"
        liveHref={path}
        previewSrc={`/preview/${pageKey}`}
        previewTitle={`Preview of the ${title} page`}
        settingsLabel="Page settings"
        entries={sections.map(({ id, type, hidden }) => ({ id, hidden, label: sectionDefinition(type).label, icon: sectionDefinition(type).icon }))}
        addable={addableSections(pageKey, sections).map((type) => ({ ...sectionDefinition(type), type }))}
        onAdd={addSection}
        onOpenMissing={setNewClient}
      >
        {selected ? (
          <SectionSettings
            key={selected.id}
            section={selected}
            definition={sectionDefinition(selected.type)}
            isFirst={selectedIndex === 0}
            isLast={selectedIndex === sections.length - 1}
            tone={selected.tone}
            onChange={(key, value) => updateSection(selected.id, (s) => ({ ...s, settings: { ...s.settings, [key]: value } }), `${selected.id}.${key}`)}
            onTone={(tone) => updateSection(selected.id, (s) => ({ ...s, tone }))}
            onToggleHidden={() => editor.toggleHidden(selected.id)}
            onMove={(delta) => editor.moveSection(selected.id, selectedIndex + delta)}
            onRemove={() => editor.removeSection(selected.id)}
            onRestore={() => updateSection(selected.id, (s) => ({ ...s, settings: sectionDefaults(pageKey, s.type) }))}
          />
        ) : selection?.kind === "page" ? (
          <PageSettings
            pageKey={pageKey}
            seo={document.seo}
            onChange={(key, value) => editor.history.change((doc) => ({ ...doc, seo: { ...doc.seo, [key]: value } }), `seo.${key}`)}
            onReset={() => editor.reset(() => resetPageAction(pageKey))}
            resetting={editor.resetting}
          />
        ) : null}
      </EditorWorkspace>
      <ConfirmDialog
        open={newClient !== null}
        title={`Create the ${newClient} case study?`}
        body={`It doesn't have a page of its own yet. A draft starts from this card with the standard layout, the same chapters as Interior Shop Fitters, and opens in its customizer. It stays off the website until you publish it.${editor.dirty ? " Your changes to this page are saved and published first." : ""}`}
        confirmLabel="Create and customize"
        onConfirm={() => newClient && void createCaseStudy(newClient)}
        onClose={() => setNewClient(null)}
      />
    </>
  );
}
