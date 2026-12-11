"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { countWhere } from "@/lib/array";
import { clamp } from "@/lib/math";
import type { RowDragSession, RowMove, RowReorderOptions, RowSlot, TableRowData } from "@/types/admin";

/** Within this distance (px) of the window's top or bottom edge, a drag scrolls the page… */
const SCROLL_EDGE = 64;
/** …by up to this many px a frame, faster nearer the edge. */
const SCROLL_SPEED = 18;
const SLIDE: KeyframeAnimationOptions = { id: "row-reorder", duration: 240, easing: "cubic-bezier(0.2, 0, 0, 1)" };

/** `rows` with one row moved to a new position. */
function moveRow(rows: TableRowData[], { key, to }: RowMove): TableRowData[] {
  const from = rows.findIndex((row) => row.key === key);
  if (from === -1 || from === to) return rows;
  const next = rows.slice();
  const [row] = next.splice(from, 1);
  next.splice(Math.min(Math.max(to, 0), next.length), 0, row);
  return next;
}

const translateY = (offset: number) => (offset ? `translate3d(0, ${offset}px, 0)` : "");

/**
 * Where a row is drawn, from the top of its <tbody>: part-way through a slide or a drag, that's where it is
 * on screen. (Rects, not offsetTop: Chrome measures a positioned <tr>'s offsetTop from elsewhere.)
 */
function slotOf(row: HTMLTableRowElement, body: HTMLTableSectionElement): RowSlot {
  const rect = row.getBoundingClientRect();
  return { top: rect.top - body.getBoundingClientRect().top, height: rect.height };
}

/** Each row's drawn position, by key. */
function drawnTops(body: HTMLTableSectionElement): Map<string, number> {
  const tops = new Map<string, number>();
  for (const row of body.rows) {
    const key = row.dataset.rowKey;
    if (key) tops.set(key, slotOf(row, body).top);
  }
  return tops;
}

function stopSlide(row: HTMLTableRowElement) {
  for (const animation of row.getAnimations()) if (animation.id === SLIDE.id) animation.cancel();
}

/** Where the dragged row would land: after every other row on its page whose middle is above its own. */
function dropIndex({ slots, from, offset, pageStart }: RowDragSession): number {
  const own = slots[from - pageStart];
  const middle = own.top + offset + own.height / 2;
  return pageStart + countWhere(slots, (slot) => slot !== own && slot.top + slot.height / 2 < middle);
}

/** Moves the rows between the dragged row's place and where it would land by one row, opening a gap there. */
function openGap({ body, row, slots, from, index, pageStart }: RowDragSession) {
  const start = from - pageStart;
  const end = index - pageStart;
  const height = slots[start].height;
  Array.from(body.rows).forEach((other, position) => {
    if (other === row) return;
    const shift = start < position && position <= end ? -height : end <= position && position < start ? height : 0;
    other.style.transform = translateY(shift);
  });
}

/** Ends the drag's drawing: rows go back to their layout positions, with no transition. */
function clearDrag(body: HTMLTableSectionElement) {
  delete body.dataset.sorting;
  for (const row of body.rows) row.style.transform = "";
}

/**
 * Drag-and-drop ordering for a table's rows: drag a row by its handle (mouse, touch or pen), or focus the
 * handle and press the up/down arrow keys. The new order shows at once and saves in the background through
 * the row's Server Action; if saving fails the row slides back and the error is returned for display.
 *
 * While dragging, the row follows the pointer and the rows it passes glide aside, all drawn with transforms
 * once a frame, so React doesn't re-render the table until the drop. On the drop every row slides from where
 * it is drawn to its new place.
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
  /** Where rows were drawn just before a move, so the next render can slide them from there. Null: nothing to slide. */
  const before = useRef<Map<string, number> | null>(null);
  const focusKey = useRef<string | null>(null);

  const ordered = useMemo(() => (drag ? moveRow(saved, drag) : saved), [saved, drag]);

  // Handlers (some run from window listeners) always work on the current list and options.
  useLayoutEffect(() => {
    latest.current = saved;
    options.current = { locked, onMoved };
  });

  /** Remembers where rows are drawn now; call right before changing the order. */
  const snapshot = useCallback(() => {
    if (bodyRef.current) before.current = drawnTops(bodyRef.current);
  }, []);

  // Only after a move (when a snapshot exists): rows that changed place slide there from where they were
  // drawn (FLIP), and a row moved from the keyboard keeps focus on its handle, even if React re-inserted it.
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
          stopSlide(row);
          const { top } = slotOf(row, body);
          if (Math.abs(was - top) < 0.5) continue;
          row.animate([{ transform: translateY(was - top) }, { transform: "none" }], SLIDE);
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
      const row = event.currentTarget.closest("tr");
      const list = latest.current;
      const from = list.findIndex((item) => item.key === key);
      const pageStart = list.findIndex((item) => item.key === body.rows[0]?.dataset.rowKey);
      if (!row || from === -1 || pageStart === -1) return;
      // The press starts a drag: no text selection, no focus ring.
      event.preventDefault();

      // A row still sliding from the last move settles at once, so the drag measures where rows really are.
      for (const each of body.rows) stopSlide(each);
      const slots = Array.from(body.rows, (each) => slotOf(each, body));
      const own = slots[from - pageStart];
      const last = slots[slots.length - 1];
      const root = document.documentElement;
      const current: RowDragSession = {
        key,
        pointerId: event.pointerId,
        body,
        row,
        slots,
        pageStart,
        from,
        index: from,
        y: event.clientY,
        grab: event.clientY - body.getBoundingClientRect().top,
        offset: 0,
        min: slots[0].top - own.top,
        max: last.top + last.height - own.top - own.height,
        frame: 0,
        stop: () => {},
      };

      // Once a frame: scroll near the window's edges, draw the row under the pointer, open the gap it would fill.
      const tick = () => {
        const height = window.innerHeight;
        const depth = current.y < SCROLL_EDGE ? current.y - SCROLL_EDGE : current.y > height - SCROLL_EDGE ? current.y - (height - SCROLL_EDGE) : 0;
        if (depth !== 0) window.scrollBy(0, Math.round((clamp(depth, -SCROLL_EDGE, SCROLL_EDGE) / SCROLL_EDGE) * SCROLL_SPEED));

        const offset = clamp(current.y - body.getBoundingClientRect().top - current.grab, current.min, current.max);
        if (offset !== current.offset) {
          current.offset = offset;
          row.style.transform = translateY(offset);
          const index = dropIndex(current);
          if (index !== current.index) {
            current.index = index;
            openGap(current);
          }
        }
        current.frame = requestAnimationFrame(tick);
      };

      const finish = (commit: boolean) => {
        current.stop();
        session.current = null;
        const to = commit ? current.index : current.from;
        // Hand the order back to React in this same task: the rows never paint at their old places in
        // between, and each slides from where it is drawn now to its place in the new order.
        before.current = drawnTops(body);
        clearDrag(body);
        if (to === current.from) {
          flushSync(() => setDrag(null));
          return;
        }
        flushSync(() => setDrag({ key, to }));
        save(key, to);
        setDrag(null);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (e.pointerId === current.pointerId) current.y = e.clientY;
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
      // Listen on the window, so the drag carries on wherever the pointer goes.
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("pointercancel", onPointerCancel);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("blur", onBlur);
      // A grabbing cursor everywhere and no text selection until the drop (see theme.css); the other rows
      // glide aside while `data-sorting` is on the <tbody> (see TableRow).
      root.dataset.rowDragging = "";
      body.dataset.sorting = "";
      current.frame = requestAnimationFrame(tick);

      session.current = current;
      focusKey.current = null;
      setError(null);
      setDrag({ key, to: from });
    },
    [save],
  );

  return {
    /** The rows in their current order: saved, plus any move still saving. */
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
