"use client";

import { useCallback, useRef, useState } from "react";
import type { EditorHistory } from "@/types/editor";
import type { PageDocument } from "@/types/page-builder";

const LIMIT = 100;
const MERGE_MS = 800;

/** The editor's document with undo/redo. Keystrokes in one field within a moment of each other are one step. */
export function useEditorHistory(initial: PageDocument): EditorHistory {
  const [state, setState] = useState({ past: [] as PageDocument[], present: initial, future: [] as PageDocument[] });
  const last = useRef<{ key: string; at: number } | null>(null);

  const change = useCallback<EditorHistory["change"]>((update, mergeKey) => {
    const now = performance.now();
    const merge = mergeKey !== undefined && last.current?.key === mergeKey && now - last.current.at < MERGE_MS;
    last.current = mergeKey === undefined ? null : { key: mergeKey, at: now };
    setState(({ past, present }) => ({
      past: merge ? past : [...past, present].slice(-LIMIT),
      present: update(present),
      future: [],
    }));
  }, []);

  const replace = useCallback((document: PageDocument) => {
    last.current = null;
    setState({ past: [], present: document, future: [] });
  }, []);

  const undo = useCallback(() => {
    last.current = null;
    setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s));
  }, []);

  const redo = useCallback(() => {
    last.current = null;
    setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);

  return { document: state.present, change, replace, undo, redo, canUndo: state.past.length > 0, canRedo: state.future.length > 0 };
}
