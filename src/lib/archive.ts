import { ConflictError } from "@/lib/errors";

/** Someone archived stays as they are until they are restored. */
export function assertNotArchived({ name, archived }: { name: string; archived: boolean }): void {
  if (archived) throw new ConflictError(`${name} is archived. Restore them first.`);
}
