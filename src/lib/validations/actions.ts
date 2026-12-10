import { z } from "zod";
import { idSchema } from "@/lib/validations/common";

/** Arguments bound to Server Actions travel through the client, so re-validate them. */
export const parseId = (value: unknown): string => idSchema.parse(value);
export const parseFlag = (value: unknown): boolean => z.boolean().parse(value);
/** A 0-based place in a manually ordered list. */
export const parsePosition = (value: unknown): number => z.number().int().nonnegative().parse(value);
