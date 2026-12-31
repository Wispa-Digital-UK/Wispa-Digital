import { z } from "zod";
import { idSchema } from "@/lib/validations/common";

export const folderNameSchema = z.object({ folder: z.string().trim().max(100, "Keep it under 100 letters.").default("") });

export const folderKindSchema = z.enum(["department", "job"]);

/** Which part of the backup to download; neither is everything. */
export const backupFilterSchema = z.object({
  department: z.union([idSchema, z.literal("none")]).optional(),
  year: z.coerce.number().int().min(2000).max(2200).optional(),
});
