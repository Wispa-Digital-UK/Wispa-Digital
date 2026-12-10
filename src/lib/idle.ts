import type { IdleTask } from "@/types/motion";

const queue: IdleTask[] = [];
let scheduled = false;

// Safari has no requestIdleCallback.
const requestIdle = (callback: () => void) =>
  typeof requestIdleCallback === "function" ? requestIdleCallback(callback, { timeout: 2000 }) : setTimeout(callback, 50);

function flush() {
  scheduled = false;
  queue.shift()?.();
  if (queue.length) schedule();
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  requestIdle(flush);
}

/**
 * Runs a task in a later idle period, one task per period, so start-up work is spread over many
 * short tasks instead of one long one that blocks input. Returns a function that cancels it.
 */
export function whenIdle(task: IdleTask) {
  queue.push(task);
  schedule();
  return () => {
    const i = queue.indexOf(task);
    if (i >= 0) queue.splice(i, 1);
  };
}
