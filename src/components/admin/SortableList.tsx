"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { DragHandle } from "@/components/admin/data-table/DragHandle";
import { DragNote } from "@/components/admin/DragNote";
import { useDragOrder } from "@/hooks/useDragOrder";
import { useToast } from "@/hooks/useToast";
import { moveItem } from "@/lib/array";
import { cn } from "@/lib/utils";
import type { SortableListProps } from "@/types/admin";

/** A list whose order is kept on the server: drag an item to its place. It shows at once and saves in the background. */
export function SortableList({ items, action, canMove, className, itemClassName }: SortableListProps) {
  const router = useRouter();
  const toast = useToast();
  const [, startTransition] = useTransition();
  const saving = useRef(0);
  // The order as dragged, until the server's own shows it too.
  const [order, setOrder] = useState<string[] | null>(null);
  const placeOf = (id: string) => (order?.includes(id) ? order.indexOf(id) : items.length);
  const shown = order ? items.toSorted((a, b) => placeOf(a.id) - placeOf(b.id)) : items;

  const { listRef, handle, note } = useDragOrder<HTMLUListElement>({
    onMove: (from, to) => {
      const ids = shown.map((item) => item.id);
      setOrder(moveItem(ids, from, to - from));
      saving.current += 1;
      startTransition(async () => {
        const result = await action(ids[from], ids[to]);
        saving.current -= 1;
        if (!result.ok) toast(result.message, "error");
        if (saving.current) return;
        startTransition(() => {
          setOrder(null);
          router.refresh();
        });
      });
    },
  });

  return (
    <>
      <ul ref={listRef} className={className}>
        {shown.map((item, index) => (
          <li key={item.id} className={cn("group/row flex items-center gap-2", itemClassName)}>
            {canMove ? <DragHandle {...handle(index, item.label)} /> : null}
            <div className="min-w-0 flex-1">{item.content}</div>
          </li>
        ))}
      </ul>
      {canMove ? <DragNote {...note} /> : null}
    </>
  );
}
