"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useEditorHistory } from "@/hooks/useEditorHistory";
import { stableStringify } from "@/lib/json";
import type { ActionResult, FieldErrors } from "@/types/actions";
import type { DocumentEditor, EditableDocument, EditorNotice, EditorSelection, SaveState, SectionOf } from "@/types/editor";

/**
 * Everything the editor does to a document, whatever it is: selecting, editing, moving, adding and removing
 * sections, undo/redo, saving, and guarding unsaved changes. Changes go live when saved.
 */
export function useDocumentEditor<D extends EditableDocument>(initial: D, saveDocument: (document: D) => Promise<ActionResult<D>>): DocumentEditor<D> {
  type Section = SectionOf<D>;
  const router = useRouter();
  const history = useEditorHistory(initial);
  const { document, change, replace, undo, redo } = history;
  const [saved, setSaved] = useState(initial);
  const savedJson = useMemo(() => stableStringify(saved), [saved]);
  const dirty = useMemo(() => stableStringify(document) !== savedJson, [document, savedJson]);
  const [selection, select] = useState<EditorSelection>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [notice, setNotice] = useState<EditorNotice | null>(null);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [resetting, startReset] = useTransition();

  const sections: Section[] = document.sections;
  const selectedIndex = selection?.kind === "section" ? sections.findIndex((s) => s.id === selection.id) : -1;

  const setSections = (update: (list: Section[]) => Section[], mergeKey?: string) =>
    change((doc) => ({ ...doc, sections: update(doc.sections) }), mergeKey);

  const updateSection: DocumentEditor<D>["updateSection"] = (id, update, mergeKey) =>
    setSections((list) => list.map((s) => (s.id === id ? update(s) : s)), mergeKey);

  const moveSection = (id: string, to: number) =>
    setSections((list) => {
      const section = list.find((s) => s.id === id);
      return section ? list.filter((s) => s !== section).toSpliced(Math.max(0, to), 0, section) : list;
    });

  const insertSection = (section: Section, index: number) => {
    setSections((list) => list.toSpliced(index, 0, section));
    select({ kind: "section", id: section.id });
  };

  const removeSection = (id: string) => {
    setSections((list) => list.filter((s) => s.id !== id));
    select(null);
  };

  const save = useCallback(async () => {
    if (!dirty) return true;
    if (saveState === "saving") return false;
    setSaveState("saving");
    const result = await saveDocument(document);
    if (result.ok && result.data) {
      const stored = result.data;
      setSaved(stored);
      // The server trims text; adopt its copy so the editor isn't left "dirty" by whitespace.
      if (stableStringify(stored) !== stableStringify(document)) change(() => stored);
      setErrors({});
      setSaveState("saved");
      setNotice({ tone: "success", text: result.message ?? "Saved." });
      router.refresh();
      return true;
    } else {
      const fieldErrors = result.ok ? {} : (result.fieldErrors ?? {});
      setErrors(fieldErrors);
      setSaveState("error");
      setNotice({ tone: "error", text: result.ok ? "Something went wrong." : result.message });
      // Open the first section with a problem; other parts of the document are the page's own settings.
      const first = Object.keys(fieldErrors)[0]?.split(".")[0];
      if (document.sections.some((s) => s.id === first)) select({ kind: "section", id: first });
      else if (first && first !== "sections" && first in document) select({ kind: "page" });
      return false;
    }
  }, [dirty, saveState, saveDocument, document, change, router]);

  const reset: DocumentEditor<D>["reset"] = (run) =>
    startReset(async () => {
      const result = await run();
      if (result.ok && result.data) {
        replace(result.data);
        setSaved(result.data);
        setErrors({});
        select(null);
        setNotice({ tone: "success", text: result.message ?? "Page reset." });
      } else if (!result.ok) {
        setNotice({ tone: "error", text: result.message });
      }
    });

  const navigate = useCallback((href: string) => (dirty ? setLeaveTo(href) : router.push(href)), [dirty, router]);

  /* Next keeps this screen alive after leaving it: coming back picks up what was saved elsewhere meanwhile. */
  const [loaded, setLoaded] = useState(initial);
  if (loaded !== initial) {
    setLoaded(initial);
    if (!dirty && stableStringify(initial) !== savedJson) {
      replace(initial);
      setSaved(initial);
    }
  }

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

  return {
    history,
    document,
    dirty,
    saveState,
    errors,
    notice,
    notify: setNotice,
    dismissNotice: useCallback(() => setNotice(null), []),
    selection,
    select,
    selected: selectedIndex >= 0 ? sections[selectedIndex] : null,
    selectedIndex,
    updateSection,
    toggleHidden: (id) => updateSection(id, (s) => ({ ...s, hidden: !s.hidden })),
    moveSection,
    insertSection,
    removeSection,
    save,
    reset,
    resetting,
    navigate,
    leaveTo,
    confirmLeave: () => {
      if (!leaveTo) return;
      replace(saved);
      setErrors({});
      router.push(leaveTo);
    },
    cancelLeave: () => setLeaveTo(null),
  };
}
