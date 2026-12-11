/** Copy of `items` with the item at `index` moved `delta` places. */
export function moveItem<T>(items: T[], index: number, delta: number): T[] {
  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(index + delta, 0, item);
  return next;
}

/** How many of `items` pass `test`. */
export function countWhere<T>(items: T[], test: (item: T) => boolean): number {
  return items.reduce((count, item) => (test(item) ? count + 1 : count), 0);
}
