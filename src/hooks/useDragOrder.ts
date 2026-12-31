"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { moveItem } from "@/lib/array";
import { drawnSlots, dropPlace, gapShift, isGrid, movableRange, scrollerOf } from "@/lib/drag-order";
import { clamp } from "@/lib/math";
import type { DragHandleProps, DragOrderOptions, DragOrderSession, DragSlot } from "@/types/admin";

/** This near (px) to the edge of what scrolls, a drag scrolls it, by up to this many px a frame. */
const SCROLL_EDGE = 56;
const SCROLL_SPEED = 16;
const EASING = "cubic-bezier(0.2, 0, 0, 1)";

const lessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const translate = (x: number, y: number) => (x || y ? `translate3d(${x}px, ${y}px, 0)` : "");
const itemsOf = (list: HTMLElement) => Array.from(list.children) as HTMLElement[];

/** Slides each item from where it was drawn to its new place. `order` says which old place each one comes from. */
function slide(list: HTMLElement, was: DragSlot[], order: number[], moved: number) {
  if (lessMotion()) return;
  const now = drawnSlots(list);
  itemsOf(list).forEach((item, place) => {
    const from = was[order[place]];
    const x = from.left - now[place].left;
    const y = from.top - now[place].top;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) return;
    const animation = item.animate([{ transform: translate(x, y) }, { transform: "none" }], { duration: 220, easing: EASING });
    if (place !== moved) return;
    // The dropped item lands on top of the ones it passes.
    item.style.position = "relative";
    item.style.zIndex = "10";
    animation.onfinish = animation.oncancel = () => {
      item.style.position = "";
      item.style.zIndex = "";
    };
  });
}

/**
 * Drag-and-drop ordering for a list or a grid: put `listRef` on the element whose children are the items, and
 * `<DragHandle {...handle(index, label)} />` first in each. Works with a mouse, touch or pen, and from the keyboard
 * with the arrow keys. The dragged item follows the pointer and the others glide aside, all without rendering React
 * until the drop, when `onMove(from, to)` changes the list. Style the dragged item with `data-dragging:`.
 */
export function useDragOrder<L extends HTMLElement>({ onMove, canMove, disabled = false }: DragOrderOptions) {
  const listRef = useRef<L>(null);
  const session = useRef<DragOrderSession | null>(null);
  const options = useRef({ onMove, canMove });
  const hintId = useId();
  const [announcement, setAnnouncement] = useState("");

  useLayoutEffect(() => {
    options.current = { onMove, canMove };
  });

  // A drag still running when the list goes away must not leave listeners behind.
  useEffect(() => () => session.current?.stop(), []);

  /** Changes the order and slides everything there from where it is drawn now. */
  const move = (list: HTMLElement, from: number, to: number, label: string, was: DragSlot[]) => {
    if (from !== to) {
      flushSync(() => {
        options.current.onMove(from, to);
        setAnnouncement(`${label} moved to position ${to + 1} of ${was.length}.`);
      });
    }
    if (list.children.length !== was.length) return;
    slide(list, was, moveItem(was.map((_, index) => index), from, to - from), to);
  };

  const moveBy = (index: number, delta: number, label: string) => {
    const list = listRef.current;
    if (!list || session.current) return;
    const [first, last] = movableRange(index, list.children.length, options.current.canMove);
    const to = clamp(index + delta, first, last);
    if (to === index) {
      setAnnouncement(`${label} is already ${delta < 0 ? "first" : "last"}.`);
      return;
    }
    move(list, index, to, label, drawnSlots(list));
    list.children[to]?.querySelector<HTMLElement>("[data-drag-handle]")?.focus();
  };

  const start = (event: ReactPointerEvent<HTMLElement>, from: number, label: string) => {
    const list = listRef.current;
    const item = list?.children[from] as HTMLElement | undefined;
    if (!list || !item || session.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    // The press starts a drag: no text selection, no focus ring.
    event.preventDefault();

    const items = itemsOf(list);
    for (const each of items) for (const animation of each.getAnimations()) animation.cancel();
    const slots = drawnSlots(list);
    const grid = isGrid(slots);
    const own = slots[from];
    const range = movableRange(from, slots.length, options.current.canMove);
    const allowed = slots.slice(range[0], range[1] + 1);
    const box = list.getBoundingClientRect();
    const scroller = scrollerOf(list);
    const root = document.documentElement;
    const pointer = { x: event.clientX, y: event.clientY };
    const grab = { x: pointer.x - box.left, y: pointer.y - box.top };
    let place = from;
    let frame = 0;

    // Once a frame: scroll near the edges, draw the item under the pointer, open the gap it would fill.
    const tick = () => {
      const view = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
      const past = pointer.y < view.top + SCROLL_EDGE ? pointer.y - view.top - SCROLL_EDGE : pointer.y > view.bottom - SCROLL_EDGE ? pointer.y - view.bottom + SCROLL_EDGE : 0;
      if (past) (scroller ?? window).scrollBy(0, Math.round((clamp(past, -SCROLL_EDGE, SCROLL_EDGE) / SCROLL_EDGE) * SCROLL_SPEED));

      const at = list.getBoundingClientRect();
      const limit = (value: number, side: "left" | "top", size: "width" | "height") =>
        clamp(value, Math.min(...allowed.map((slot) => slot[side])) - own[side], Math.max(...allowed.map((slot) => slot[side] + slot[size])) - own[side] - own[size]);
      const x = grid ? limit(pointer.x - at.left - grab.x, "left", "width") : 0;
      const y = limit(pointer.y - at.top - grab.y, "top", "height");
      item.style.transform = translate(x, y);

      const next = dropPlace(slots, from, { x, y }, range);
      if (next !== place) {
        place = next;
        items.forEach((other, index) => {
          if (index === from) return;
          const shift = gapShift(slots, from, place, index);
          other.style.transform = translate(shift.x, shift.y);
        });
      }
      frame = requestAnimationFrame(tick);
    };

    const finish = (commit: boolean) => {
      const was = drawnSlots(list);
      session.current?.stop();
      // Items that came or went meanwhile: the places no longer match, so nothing moves.
      if (was.length === slots.length) move(list, from, commit ? place : from, label, was);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== event.pointerId) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId === event.pointerId) finish(true);
    };
    const onPointerCancel = (e: PointerEvent) => {
      if (e.pointerId === event.pointerId) finish(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Only the drag ends, not the dialog or drawer the list is in.
      e.preventDefault();
      e.stopPropagation();
      finish(false);
    };
    const onBlur = () => finish(false);

    session.current = {
      stop: () => {
        session.current = null;
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        window.removeEventListener("pointercancel", onPointerCancel);
        window.removeEventListener("keydown", onKeyDown, true);
        window.removeEventListener("blur", onBlur);
        delete root.dataset.rowDragging;
        delete item.dataset.dragging;
        for (const each of items) Object.assign(each.style, { transform: "", transition: "", position: "", zIndex: "" });
      },
    };
    // Listen on the window, so the drag carries on wherever the pointer goes.
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("blur", onBlur);
    // A grabbing cursor everywhere until the drop (see theme.css).
    root.dataset.rowDragging = "";
    item.dataset.dragging = "";
    Object.assign(item.style, { position: "relative", zIndex: "10", transition: "none" });
    if (!lessMotion()) for (const each of items) if (each !== item) each.style.transition = `transform 200ms ${EASING}`;
    frame = requestAnimationFrame(tick);
  };

  /** What the drag handle of the item at `index` needs. `label` names the item, e.g. "Launch". */
  const handle = (index: number, label: string): DragHandleProps => ({
    label,
    locked: disabled || canMove?.(index) === false,
    describedBy: hintId,
    onPointerDown: (event) => start(event, index, label),
    onMove: (delta) => moveBy(index, delta, label),
  });

  return { listRef, handle, note: { id: hintId, announcement } };
}
