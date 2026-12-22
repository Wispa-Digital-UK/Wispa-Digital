"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { createTaskAction, moveTaskAction, quickAddTaskAction, updateTaskAction } from "@/app/admin/(shell)/projects/actions";
import { Button } from "@/components/ui/Button";
import { taskStages } from "@/config/projects";
import { useToast } from "@/hooks/useToast";
import { moveTaskOnBoard } from "@/lib/projects";
import type { TaskBoardProps } from "@/types/admin";
import { TASK_STATUSES, type TaskStatus } from "@/types/models/projects";
import { TaskColumn } from "./TaskColumn";
import { TaskDialog } from "./TaskDialog";

/**
 * A project's tasks as a board. Drag a card to another column to move it (it shows at once and saves in the
 * background); keyboard users open the card and change its status. Each column has a quick add at its foot.
 */
export function TaskBoard({ projectId, board, canEdit, canCreate, canDelete, options, openTaskId }: TaskBoardProps) {
  const router = useRouter();
  const toast = useToast();
  const [columns, move] = useOptimistic(board, moveTaskOnBoard);
  const [, startTransition] = useTransition();
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const drag = useRef<{ id: string; from: TaskStatus } | null>(null);
  // "new", a task's id, or nothing. A task opened from a notification's link starts open.
  const [opened, setOpened] = useState<string | null>(openTaskId ?? null);

  const editing = opened && opened !== "new" ? (TASK_STATUSES.flatMap((status) => columns[status]).find((task) => task.id === opened) ?? null) : null;
  const dialogOpen = opened === "new" || editing !== null;

  const endDrag = () => {
    drag.current = null;
    setOver(null);
    setDraggingId(null);
  };

  const drop = (to: TaskStatus) => {
    const current = drag.current;
    endDrag();
    if (!current || current.from === to) return;
    startTransition(async () => {
      move({ id: current.id, to });
      const result = await moveTaskAction(current.id, to);
      toast(result.ok ? `Moved to ${taskStages[to].label}.` : result.message, result.ok ? "success" : "error");
      router.refresh();
    });
  };

  return (
    <>
      {canCreate ? (
        <div className="mb-4 flex justify-end">
          <Button onClick={() => setOpened("new")}>
            <Plus aria-hidden="true" /> New task
          </Button>
        </div>
      ) : null}
      <h2 className="sr-only">Task board</h2>
      <div className="-mx-1 grid auto-cols-[minmax(240px,1fr)] grid-flow-col gap-3 overflow-x-auto px-1 pb-3">
        {TASK_STATUSES.map((status) => (
          <TaskColumn
            key={status}
            status={status}
            items={columns[status]}
            over={over === status}
            draggingId={draggingId}
            draggable={canEdit}
            quickAdd={canCreate ? quickAddTaskAction.bind(null, projectId) : null}
            onOpen={(task) => setOpened(task.id)}
            onDragOver={() => {
              if (!drag.current) return false;
              if (over !== status) setOver(status);
              return true;
            }}
            onDragLeave={() => setOver(null)}
            onDrop={() => drop(status)}
            onDragStart={(id) => {
              drag.current = { id, from: status };
              setDraggingId(id);
            }}
            onDragEnd={endDrag}
          />
        ))}
      </div>
      <TaskDialog
        open={dialogOpen}
        onClose={() => setOpened(null)}
        task={editing}
        action={editing ? updateTaskAction.bind(null, editing.id) : createTaskAction.bind(null, projectId)}
        options={options}
        canEdit={canEdit}
        canDelete={canDelete}
      />
    </>
  );
}
