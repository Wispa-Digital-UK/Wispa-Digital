import assert from "node:assert/strict";
import { test } from "node:test";
import { dropPlace, gapShift, movableRange } from "@/lib/drag-order";
import type { DragSlot } from "@/types/admin";

const row = (top: number, height: number): DragSlot => ({ left: 0, top, width: 300, height });
/** One short, one tall, one short, 10px apart. */
const list = [row(0, 40), row(50, 200), row(260, 40)];
const grid = [0, 1, 2, 3].map((index): DragSlot => ({ left: (index % 2) * 110, top: Math.floor(index / 2) * 60, width: 100, height: 50 }));

test("in a list, an item passes another once its edge is over the middle", () => {
  const place = (from: number, y: number) => dropPlace(list, from, { x: 0, y }, [0, 2]);
  assert.equal(place(0, 100), 0);
  assert.equal(place(0, 120), 1, "a short one passes a tall one");
  assert.equal(place(0, 260), 2);
  assert.equal(place(1, 25), 1);
  assert.equal(place(1, 35), 2, "a tall one can reach the end, though it has little room");
  assert.equal(place(1, -50), 0);
  assert.equal(place(2, -260), 0);
});

test("the others step aside by the dragged item's own height, and only those in between", () => {
  assert.deepEqual([1, 2].map((index) => gapShift(list, 0, 1, index).y), [-50, 0]);
  assert.deepEqual([0, 1].map((index) => gapShift(list, 2, 0, index).y), [50, 50]);
});

test("in a grid, it takes the nearest place and the others move over by one", () => {
  assert.equal(dropPlace(grid, 0, { x: 105, y: 55 }, [0, 3]), 3);
  assert.equal(dropPlace(grid, 3, { x: -100, y: 0 }, [0, 3]), 2);
  assert.deepEqual(gapShift(grid, 0, 3, 2), { x: 110, y: -60 });
});

test("an item can't pass one that stays put", () => {
  const free = [false, true, true, false, true];
  assert.deepEqual(movableRange(1, 5, (index) => free[index]), [1, 2]);
  assert.deepEqual(movableRange(4, 5, (index) => free[index]), [4, 4]);
  assert.deepEqual(movableRange(1, 3), [0, 2]);
});
