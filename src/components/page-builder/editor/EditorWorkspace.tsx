"use client";

import { useCallback, useMemo, useState } from "react";
import { AdminFormContext } from "@/components/admin/admin-form-context";
import { findEditorLink } from "@/lib/editor-links";
import type { EditableDocument, EditorDevice, EditorWorkspaceProps, OpenTarget } from "@/types/editor";
import { ConfirmDialog } from "./ConfirmDialog";
import { EditorToast } from "./EditorToast";
import { EditorTopBar } from "./EditorTopBar";
import { EmptySelection } from "./EmptySelection";
import { PreviewFrame } from "./PreviewFrame";
import { SectionList } from "./SectionList";

/**
 * The editor's screen, laid out like Shopify's theme editor: sections on the left, the live page in the middle,
 * the selected section's settings (`children`) on the right.
 */
export function EditorWorkspace<D extends EditableDocument, T extends string>(props: EditorWorkspaceProps<D, T>) {
  const { editor, href, links, exitHref, liveHref, previewSrc, previewTitle, settingsLabel, entries, addable, onAdd, starter, onOpenMissing, children } = props;
  const { document, errors, selection, select, navigate, saveState } = editor;
  const [device, setDevice] = useState<EditorDevice>("desktop");
  const invalidIds = useMemo(() => new Set(Object.keys(errors).map((path) => path.split(".")[0])), [errors]);

  const selectFromPreview = useCallback((id: string) => select({ kind: "section", id }), [select]);
  const openFromPreview = useCallback(
    (target: OpenTarget) => {
      const link = findEditorLink(links, target);
      if (link && link.href !== href) navigate(link.href);
      else if (!link && target.client?.trim()) onOpenMissing?.(target.client);
    },
    [links, href, navigate, onOpenMissing],
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-50 text-ink-900">
      <EditorTopBar
        href={href}
        links={links}
        exitHref={exitHref}
        liveHref={liveHref}
        device={device}
        onDevice={setDevice}
        dirty={editor.dirty}
        saveState={saveState}
        onSave={() => void editor.save()}
        history={editor.history}
        onNavigate={navigate}
      />
      <div className="flex min-h-0 flex-1 max-lg:flex-col max-lg:overflow-y-auto">
        <aside className="w-68 shrink-0 border-r border-ink-200 bg-card max-lg:w-full max-lg:border-r-0 max-lg:border-b" aria-label="Sections">
          <SectionList
            settingsLabel={settingsLabel}
            entries={entries}
            options={addable}
            starter={starter}
            selection={selection}
            invalidIds={invalidIds}
            onSelect={select}
            onToggleHidden={editor.toggleHidden}
            onMove={editor.moveSection}
            onAdd={onAdd}
          />
        </aside>
        <main className="min-w-0 flex-1 max-lg:hidden" aria-label="Live preview">
          <PreviewFrame
            src={previewSrc}
            title={previewTitle}
            document={document}
            device={device}
            focusId={editor.selected?.id ?? null}
            onSelect={selectFromPreview}
            onOpen={openFromPreview}
          />
        </main>
        <aside className="w-[380px] shrink-0 border-l border-ink-200 bg-card max-lg:w-full max-lg:border-l-0" aria-label="Settings">
          <AdminFormContext value={{ errors, pending: saveState === "saving" }}>{children ?? <EmptySelection />}</AdminFormContext>
        </aside>
      </div>

      <EditorToast notice={editor.notice} onDismiss={editor.dismissNotice} />
      <ConfirmDialog
        open={editor.leaveTo !== null}
        title="Leave without saving?"
        body="Your changes to this page haven't been saved. If you leave now, they'll be lost."
        confirmLabel="Discard changes"
        danger
        onConfirm={editor.confirmLeave}
        onClose={editor.cancelLeave}
      />
    </div>
  );
}
