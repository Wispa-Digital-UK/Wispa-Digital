import type { DragSlot } from "@/types/admin";

/* The sums behind useDragOrder: where items are, where a dragged one would land, and how far the others step aside. */

/** Where each item is drawn, from the list's own corner, so scrolling doesn't matter. */
export function drawnSlots(list: HTMLElement): DragSlot[] {
  const box = list.getBoundingClientRect();
  return Array.from(list.children, (item) => {
    const { left, top, width, height } = item.getBoundingClientRect();
    return { left: left - box.left, top: top - box.top, width, height };
  });
}

/** Whether the items sit side by side, not only one under another. */
export const isGrid = (slots: DragSlot[]): boolean => slots.some((slot) => Math.abs(slot.left - slots[0].left) > 1);

/** The first and last place an item may take: it can't pass one that stays put. */
export function movableRange(from: number, count: number, canMove?: (index: number) => boolean): [number, number] {
  let first = from;
  let last = from;
  while (first > 0 && canMove?.(first - 1) !== false) first -= 1;
  while (last < count - 1 && canMove?.(last + 1) !== false) last += 1;
  return [first, last];
}

/** The place a dragged item would take. In a list, it passes another once its leading edge is over that one's middle, so tall and short items both feel right. */
export function dropPlace(slots: DragSlot[], from: number, by: { x: number; y: number }, [first, last]: [number, number]): number {
  const own = slots[from];
  if (isGrid(slots)) {
    let best = from;
    let nearest = Infinity;
    for (let index = first; index <= last; index += 1) {
      const slot = slots[index];
      const away = Math.hypot(own.left + by.x + own.width / 2 - slot.left - slot.width / 2, own.top + by.y + own.height / 2 - slot.top - slot.height / 2);
      if (away < nearest) [best, nearest] = [index, away];
    }
    return best;
  }
  const middle = (index: number) => slots[index].top + slots[index].height / 2;
  let place = from;
  while (place < last && own.top + own.height + by.y > middle(place + 1)) place += 1;
  if (place > from) return place;
  while (place > first && own.top + by.y < middle(place - 1)) place -= 1;
  return place;
}

/** How far the item at `index` steps aside while the one from `from` hovers over `place`. */
export function gapShift(slots: DragSlot[], from: number, place: number, index: number): { x: number; y: number } {
  const step = from < index && index <= place ? -1 : place <= index && index < from ? 1 : 0;
  if (!step) return { x: 0, y: 0 };
  if (isGrid(slots)) return { x: slots[index + step].left - slots[index].left, y: slots[index + step].top - slots[index].top };
  const own = slots[from];
  const gap = from > 0 ? own.top - slots[from - 1].top - slots[from - 1].height : slots[1].top - own.top - own.height;
  return { x: 0, y: step * (own.height + gap) };
}

/** The nearest box around the list that scrolls, or null for the page itself. */
export function scrollerOf(list: HTMLElement): HTMLElement | null {
  for (let box = list.parentElement; box && box !== document.body; box = box.parentElement) {
    if (box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)) return box;
  }
  return null;
}
