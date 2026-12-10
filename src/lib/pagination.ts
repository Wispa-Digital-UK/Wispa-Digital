import type { PageItem } from "@/types/ui";

/** Number of pages for a list, never less than one. */
export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/**
 * The pager's slots: every page when there are few, otherwise the first and last pages, the current
 * one and its neighbours, with gaps between (1 2 3 4 5 … 53, 1 … 26 27 28 … 53).
 */
export function pageItems(current: number, total: number): PageItem[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const start = Math.max(2, Math.min(current - 1, total - 4));
  const end = Math.min(total - 1, Math.max(current + 1, 5));
  const items: PageItem[] = [1];
  if (start > 2) items.push("gap");
  for (let page = start; page <= end; page++) items.push(page);
  if (end < total - 1) items.push("gap");
  items.push(total);
  return items;
}

/** "Showing 21–40 of 45" for the page on screen. */
export function pageRange(page: number, pageSize: number, total: number): { from: number; to: number } {
  return { from: total === 0 ? 0 : (page - 1) * pageSize + 1, to: Math.min(page * pageSize, total) };
}
