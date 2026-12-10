import { z } from "zod";
import { idSchema } from "@/lib/validations/common";
import type { MoveDirection } from "@/types/common";

/** Arguments bound to Server Actions travel through the client, so re-validate them. */
export const parseId = (value: unknown): string => idSchema.parse(value);
export const parseFlag = (value: unknown): boolean => z.boolean().parse(value);
export const parseDirection = (value: unknown): MoveDirection => z.enum(["up", "down"]).parse(value);
