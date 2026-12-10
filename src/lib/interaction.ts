// Not "scroll": the browser fires one on its own while a page loads (restoring position, layout settling).
const EVENTS = ["pointermove", "pointerdown", "touchstart", "wheel", "keydown"] as const;

let interacted = false;

/**
 * Calls back once, on the visitor's first sign of activity (straight away if that has happened already).
 * Motion and WebGL wait for this so they never compete with the page's own loading work.
 * Returns a function that cancels it.
 */
export function onFirstInteraction(callback: () => void) {
  if (interacted) {
    callback();
    return () => {};
  }
  const fire = () => {
    interacted = true;
    cancel();
    callback();
  };
  const cancel = () => EVENTS.forEach((type) => window.removeEventListener(type, fire));
  EVENTS.forEach((type) => window.addEventListener(type, fire, { once: true, passive: true }));
  return cancel;
}
