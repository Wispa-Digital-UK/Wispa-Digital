/** The pointer's position inside an element, from -0.5 to 0.5 on each axis. */
export function pointerOffset(e: PointerEvent, el: Element): [number, number] {
  const r = el.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5];
}

/** Keeps --mx / --my on an element at the pointer, in px, for a spotlight gradient. Returns the cleanup. */
export function trackSpotlight(el: HTMLElement) {
  const move = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  el.addEventListener("pointermove", move);
  return () => el.removeEventListener("pointermove", move);
}
