"use client";

import { useEffect, useState } from "react";

/** Sent on the document when boxes come, go or are switched off without being clicked. */
export const BULK_CHANGED = "bulk-changed";

const boxes = (group: string) => [...document.querySelectorAll<HTMLInputElement>(`input[data-bulk="${group}"]:not(:disabled)`)];

/** Which of a list's BulkCheckbox boxes are ticked. The boxes live in server-rendered rows, so they are read from the page. */
export function useBulkSelection(group: string) {
  const [ids, setIds] = useState<string[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const read = () => {
      const all = boxes(group);
      setTotal(all.length);
      setIds(all.filter((box) => box.checked).map((box) => box.value));
    };
    read();
    const onChange = (event: Event) => {
      if (event.target instanceof HTMLInputElement && event.target.dataset.bulk === group) read();
    };
    document.addEventListener("change", onChange);
    document.addEventListener(BULK_CHANGED, read);
    return () => {
      document.removeEventListener("change", onChange);
      document.removeEventListener(BULK_CHANGED, read);
    };
  }, [group]);

  const setAll = (checked: boolean) => {
    const all = boxes(group);
    for (const box of all) box.checked = checked;
    setIds(checked ? all.map((box) => box.value) : []);
  };

  return { ids, total, setAll };
}
