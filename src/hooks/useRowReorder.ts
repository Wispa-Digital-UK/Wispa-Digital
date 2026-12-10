"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { RowDragSession, RowMove, RowReorderOptions, TableRowData } from "@/types/admin";

/** Within this distance (px) of the window's top or bottom edge, a drag scrolls the page… */
const SCROLL_EDGE = 64;
/** …by up to this many px a frame, faster nearer the edge. */
const SCROLL_SPEED = 18;
const SLIDE: KeyframeAnimationOptions = { id: "row-reorder", duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** `rows` with one row moved to a new position. */
function moveRow(rows: TableRowData[], { key, to }: RowMove): TableRowData[] {
  const from = rows.findIndex((row) => row.key === key);
  if (from === -1 || from === to) return rows;
  const next = rows.slice();
  const [row] = next.splice(from, 1);
  next.splice(Math.min(Math.max(to, 0), next.length), 0, row);
  return next;
}

/** Each row's layout position (offsetTop, which ignores slide transforms), by key. */
function rowTops(body: HTMLTableSectionElement): Map<string, number> {
  const tops = new Map<string, number>();
  for (const row of body.rows) {
    const key = row.dataset.rowKey;
    if (key) tops.set(key, row.offsetTop);
  }
  return tops;
}

/**
 * Where the dragged row belongs: after every other row on the page whose middle is above the pointer.
 * Reads layout positions (offsetTop), so rows part-way through a slide don't throw it off.
 */
function dropIndex(session: RowDragSession): number {
  const { body } = session;
  // The pointer in the table's coordinates, where offsetTop is measured.
  const y = session.y - body.getBoundingClientRect().top + body.offsetTop;
  let index = session.pageStart;
  for (const row of body.rows) {
    const key = row.dataset.rowKey;
    if (key && key !== session.key && row.offsetTop + row.offsetHeight / 2 < y) index += 1;
  }
  return index;
}

/**
 * Drag-and-drop ordering for a table's rows: drag a row by its handle (mouse, touch or pen), or focus the
 * handle and press the up/down arrow keys. The new order shows at once and saves in the background through
 * the row's Server Action; if saving fails the row slides back and the error is returned for display.
 *
 * Attach `bodyRef` to the <tbody>; its rows need `data-row-key` and their handles `data-drag-handle`.
 * `startDrag` and `moveBy` keep their identity across renders, so memoised rows can skip re-rendering.
 */
export function useRowReorder(rows: TableRowData[], { locked, onMoved }: RowReorderOptions) {
  const router = useRouter();
  const [saved, applyMove] = useOptimistic(rows, moveRow);
  const [, startTransition] = useTransition();
  const [drag, setDrag] = useState<RowMove | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [error, setError] = useState<string | null>(null);

  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const session = useRef<RowDragSession | null>(null);
  const latest = useRef(saved);
  const options = useRef({ locked, onMoved });
  /** Row positions just before a move, so the next render can slide rows from there. Null: nothing to slide. */
  const before = useRef<Map<string, number> | null>(null);
  const focusKey = useRef<string | null>(null);

  const ordered = useMemo(() => (drag ? moveRow(saved, drag) : saved), [saved, drag]);

  // Handlers (some run from window listeners) always work on the current list and options.
  useLayoutEffect(() => {
    latest.current = saved;
    options.current = { locked, onMoved };
  });

  /** Remembers where rows are now; call right before changing the order. */
  const snapshot = useCallback(() => {
    if (bodyRef.current) before.current = rowTops(bodyRef.current);
  }, []);

  // Only after a move (when a snapshot exists): rows that changed place slide there from where they were
  // (FLIP), and a row moved from the keyboard keeps focus on its handle, even if React re-inserted it.
  // Other renders (typing, sorting, paging, toggles) do no layout work here.
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;

    if (before.current) {
      const from = before.current;
      before.current = null;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        for (const row of body.rows) {
          const key = row.dataset.rowKey;
          const was = key ? from.get(key) : undefined;
          if (was === undefined) continue;
          const top = row.offsetTop;
          if (was === top) continue;
          // Start from where the row is drawn now, which may be part-way through an earlier slide.
          const transform = getComputedStyle(row).transform;
          const drawn = was + (transform === "none" ? 0 : new DOMMatrixReadOnly(transform).m42);
          for (const animation of row.getAnimations()) if (animation.id === SLIDE.id) animation.cancel();
          row.animate([{ transform: `translateY(${drawn - top}px)` }, { transform: "none" }], SLIDE);
        }
      }
    }

    if (focusKey.current) {
      const handle = body.querySelector<HTMLElement>(`tr[data-row-key="${CSS.escape(focusKey.current)}"] [data-drag-handle]`);
      if (handle) {
        if (document.activeElement !== handle) handle.focus();
        focusKey.current = null;
      }
    }
  });

  // A drag still running when the table goes away must not leave listeners behind.
  useEffect(() => () => session.current?.stop(), []);

  const save = useCallback(
    (key: string, to: number) => {
      const list = latest.current;
      const target = list.find((row) => row.key === key)?.reorder;
      if (!target) return;
      setError(null);
      setAnnouncement(`${target.label} moved to position ${to + 1} of ${list.length}.`);
      options.current.onMoved?.(to);
      startTransition(async () => {
        applyMove({ key, to });
        const result = await target.action(to);
        if (result.ok) {
          startTransition(() => router.refresh());
          return;
        }
        // The optimistic move is undone as this transition ends: the row slides back.
        snapshot();
        startTransition(() => setError(`Couldn't move ${target.label}. ${result.message}`));
      });
    },
    [applyMove, router, snapshot],
  );

  /** Keyboard: moves a row one place up (-1) or down (1), across pages if need be. */
  const moveBy = useCallback(
    (key: string, delta: number) => {
      if (options.current.locked || session.current) return;
      const list = latest.current;
      const from = list.findIndex((row) => row.key === key);
      const to = Math.min(Math.max(from + delta, 0), list.length - 1);
      if (from === -1) return;
      if (to === from) {
        setAnnouncement(`${list[from].reorder?.label ?? "This row"} is already ${delta < 0 ? "first" : "last"}.`);
        return;
      }
      snapshot();
      focusKey.current = key;
      save(key, to);
    },
    [save, snapshot],
  );

  /** Pointer: starts a drag from a row's handle. The row follows the pointer within its page. */
  const startDrag = useCallback(
    (event: ReactPointerEvent<HTMLElement>, key: string) => {
      const body = bodyRef.current;
      if (options.current.locked || session.current || !body || (event.pointerType === "mouse" && event.button !== 0)) return;
      const list = latest.current;
      const from = list.findIndex((row) => row.key === key);
      const pageStart = list.findIndex((row) => row.key === body.rows[0]?.dataset.rowKey);
      if (from === -1 || pageStart === -1) return;
      // The press starts a drag: no text selection, no focus ring.
      event.preventDefault();

      const root = document.documentElement;
      const current: RowDragSession = { key, pointerId: event.pointerId, body, pageStart, from, index: from, y: event.clientY, frame: 0, stop: () => {} };

      const update = () => {
        const index = dropIndex(current);
        if (index === current.index) return;
        current.index = index;
        snapshot();
        setDrag({ key, to: index });
      };
      // Near the window's top or bottom edge, scroll the page so rows out of view can be reached.
      const autoScroll = () => {
        const height = window.innerHeight;
        const depth = current.y < SCROLL_EDGE ? current.y - SCROLL_EDGE : current.y > height - SCROLL_EDGE ? current.y - (height - SCROLL_EDGE) : 0;
        if (depth !== 0) {
          window.scrollBy(0, Math.round((Math.max(-SCROLL_EDGE, Math.min(SCROLL_EDGE, depth)) / SCROLL_EDGE) * SCROLL_SPEED));
          update();
        }
        current.frame = requestAnimationFrame(autoScroll);
      };
      const finish = (commit: boolean) => {
        current.stop();
        session.current = null;
        const moved = current.index !== current.from;
        // Cancelled after moving: the row slides back to where it was.
        if (moved && !commit) snapshot();
        setDrag(null);
        if (moved && commit) save(key, current.index);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerId !== current.pointerId) return;
        current.y = e.clientY;
        update();
      };
      const onPointerUp = (e: PointerEvent) => {
        if (e.pointerId === current.pointerId) finish(true);
      };
      const onPointerCancel = (e: PointerEvent) => {
        if (e.pointerId === current.pointerId) finish(false);
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        finish(false);
      };
      const onBlur = () => finish(false);

      current.stop = () => {
        cancelAnimationFrame(current.frame);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerCancel);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("blur", onBlur);
        delete root.dataset.rowDragging;
      };
      // Listen on the window: React may re-insert the row (and its handle) as it moves, which would end
      // pointer capture on the handle itself.
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerCancel);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("blur", onBlur);
      // A grabbing cursor everywhere and no text selection until the drop (see theme.css).
      root.dataset.rowDragging = "";
      current.frame = requestAnimationFrame(autoScroll);

      session.current = current;
      focusKey.current = null;
      setError(null);
      setDrag({ key, to: from });
    },
    [save, snapshot],
  );

  return {
    /** The rows in their current order: saved, plus any move still saving, plus the drag preview. */
    rows: ordered,
    /** Key of the row being dragged. */
    dragKey: drag?.key ?? null,
    bodyRef,
    startDrag,
    moveBy,
    /** For a polite live region: what the last move did. */
    announcement,
    /** Why the last move didn't save. */
    error,
  };
}
