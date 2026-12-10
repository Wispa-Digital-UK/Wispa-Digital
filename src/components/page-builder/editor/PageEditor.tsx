"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { resetPageAction, savePageAction } from "@/app/admin/(editor)/pages/actions";
import { AdminFormContext } from "@/components/admin/admin-form-context";
import { useEditorHistory } from "@/hooks/useEditorHistory";
import { stableStringify } from "@/lib/json";
import { createSection, newSectionId, sectionDefaults } from "@/lib/page-builder";
import type { FieldErrors } from "@/types/actions";
import type { EditorDevice, EditorNotice, EditorSelection, PageEditorProps, SaveState } from "@/types/editor";
import type { PageDocument, SectionInstance, SectionType } from "@/types/page-builder";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditorToast } from "./EditorToast";
import { EditorTopBar } from "./EditorTopBar";
import { EmptySelection } from "./EmptySelection";
import { PageSettings } from "./PageSettings";
import { PreviewFrame } from "./PreviewFrame";
import { SectionList } from "./SectionList";
import { SectionSettings } from "./SectionSettings";

const moveTo = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/**
 * The page editor, laid out like Shopify's theme editor: sections on the left, the live page in
 * the middle, the selected section's settings on the right. Changes preview instantly and go
 * live when saved; until then they can be undone.
 */
export function PageEditor({ pageKey, initial, pages }: PageEditorProps) {
  const router = useRouter();
  const history = useEditorHistory(initial);
  const { document, change, undo, redo } = history;
  const [savedJson, setSavedJson] = useState(() => stableStringify(initial));
  const dirty = useMemo(() => stableStringify(document) !== savedJson, [document, savedJson]);
  const [selection, setSelection] = useState<EditorSelection>(null);
  const [device, setDevice] = useState<EditorDevice>("desktop");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [notice, setNotice] = useState<EditorNotice | null>(null);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [resetting, startReset] = useTransition();

  const sections = document.sections;
  const selectedIndex = selection?.kind === "section" ? sections.findIndex((s) => s.id === selection.id) : -1;
  const selected = selectedIndex >= 0 ? sections[selectedIndex] : null;
  const invalidIds = useMemo(() => new Set(Object.keys(errors).map((path) => path.split(".")[0])), [errors]);

  const setSections = (update: (list: SectionInstance[]) => SectionInstance[], mergeKey?: string) =>
    change((doc) => ({ ...doc, sections: update(doc.sections) }), mergeKey);

  const updateSection = (id: string, update: (section: SectionInstance) => SectionInstance, mergeKey?: string) =>
    setSections((list) => list.map((s) => (s.id === id ? update(s) : s)), mergeKey);

  const moveSection = (id: string, to: number) =>
    setSections((list) => {
      const from = list.findIndex((s) => s.id === id);
      return from < 0 ? list : moveTo(list, from, Math.max(0, Math.min(list.length - 1, to)));
    });

  const addSection = (type: SectionType) => {
    const id = newSectionId(type, sections);
    const at = selectedIndex >= 0 ? selectedIndex + 1 : sections.length;
    setSections((list) => moveTo([...list, createSection(pageKey, type, id)], list.length, at));
    setSelection({ kind: "section", id });
  };

  const save = useCallback(async () => {
    if (!dirty || saveState === "saving") return;
    setSaveState("saving");
    const result = await savePageAction(pageKey, document);
    if (result.ok && result.data) {
      const saved: PageDocument = result.data;
      setSavedJson(stableStringify(saved));
      // The server trims text; adopt its copy so the editor isn't left "dirty" by whitespace.
      if (stableStringify(saved) !== stableStringify(document)) change(() => saved);
      setErrors({});
      setSaveState("saved");
      setNotice({ tone: "success", text: result.message ?? "Saved." });
      router.refresh();
    } else {
      const fieldErrors = result.ok ? {} : (result.fieldErrors ?? {});
      setErrors(fieldErrors);
      setSaveState("error");
      setNotice({ tone: "error", text: result.ok ? "Something went wrong." : result.message });
      // Open the first section with a problem.
      const first = Object.keys(fieldErrors)[0]?.split(".")[0];
      if (first === "seo") setSelection({ kind: "page" });
      else if (first && sections.some((s) => s.id === first)) setSelection({ kind: "section", id: first });
    }
  }, [dirty, saveState, pageKey, document, change, router, sections]);

  const reset = () =>
    startReset(async () => {
      const result = await resetPageAction(pageKey);
      if (result.ok && result.data) {
        history.replace(result.data);
        setSavedJson(stableStringify(result.data));
        setErrors({});
        setSelection(null);
        setNotice({ tone: "success", text: result.message ?? "Page reset." });
      } else if (!result.ok) {
        setNotice({ tone: "error", text: result.message });
      }
    });

  const navigate = (href: string) => (dirty ? setLeaveTo(href) : router.push(href));

  /* Keyboard: save, undo, redo. Undo is left to the browser while typing in a field. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        void save();
        return;
      }
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable=true]");
      if (typing) return;
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save, undo, redo]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const selectFromPreview = useCallback((id: string) => setSelection({ kind: "section", id }), []);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-50 text-ink-900">
      <EditorTopBar
        pageKey={pageKey}
        pages={pages}
        device={device}
        onDevice={setDevice}
        dirty={dirty}
        saveState={saveState}
        onSave={() => void save()}
        history={history}
        onNavigate={navigate}
      />
      <div className="flex min-h-0 flex-1 max-lg:flex-col max-lg:overflow-y-auto">
        <aside className="w-68 shrink-0 border-r border-ink-200 bg-card max-lg:w-full max-lg:border-r-0 max-lg:border-b" aria-label="Sections">
          <SectionList
            pageKey={pageKey}
            sections={sections}
            selection={selection}
            invalidIds={invalidIds}
            onSelect={setSelection}
            onToggleHidden={(id) => updateSection(id, (s) => ({ ...s, hidden: !s.hidden }))}
            onMove={moveSection}
            onAdd={addSection}
          />
        </aside>
        <main className="min-w-0 flex-1 max-lg:hidden" aria-label="Live preview">
          <PreviewFrame
            pageKey={pageKey}
            document={document}
            device={device}
            focusId={selected?.id ?? null}
            onSelect={selectFromPreview}
          />
        </main>
        <aside className="w-[380px] shrink-0 border-l border-ink-200 bg-card max-lg:w-full max-lg:border-l-0" aria-label="Settings">
          <AdminFormContext value={{ errors, pending: saveState === "saving" }}>
            {selected ? (
              <SectionSettings
                key={selected.id}
                section={selected}
                index={selectedIndex}
                count={sections.length}
                onChange={(key, value) => updateSection(selected.id, (s) => ({ ...s, settings: { ...s.settings, [key]: value } }), `${selected.id}.${key}`)}
                onTone={(tone) => updateSection(selected.id, (s) => ({ ...s, tone }))}
                onToggleHidden={() => updateSection(selected.id, (s) => ({ ...s, hidden: !s.hidden }))}
                onMove={(to) => moveSection(selected.id, to)}
                onRemove={() => {
                  setSections((list) => list.filter((s) => s.id !== selected.id));
                  setSelection(null);
                }}
                onRestore={() => updateSection(selected.id, (s) => ({ ...s, settings: sectionDefaults(pageKey, s.type) }))}
              />
            ) : selection?.kind === "page" ? (
              <PageSettings
                pageKey={pageKey}
                seo={document.seo}
                onChange={(key, value) => change((doc) => ({ ...doc, seo: { ...doc.seo, [key]: value } }), `seo.${key}`)}
                onReset={reset}
                resetting={resetting}
              />
            ) : (
              <EmptySelection />
            )}
          </AdminFormContext>
        </aside>
      </div>

      <EditorToast notice={notice} onDismiss={() => setNotice(null)} />
      <ConfirmDialog
        open={leaveTo !== null}
        title="Leave without saving?"
        body="Your changes to this page haven't been saved. If you leave now, they'll be lost."
        confirmLabel="Discard changes"
        danger
        onConfirm={() => leaveTo && router.push(leaveTo)}
        onClose={() => setLeaveTo(null)}
      />
    </div>
  );
}
