import "server-only";
import { TEST_PROJECT } from "@/config/drive";
import { env } from "@/lib/env";
import { apiProject, databaseProject } from "@/lib/supabase-project";
import type { DrivePlace } from "@/types/drive";

/**
 * Where this server may run backups: the live site, or the test project. Null anywhere else, such as a developer's
 * computer or a preview on the live database. Both addresses are looked at, as one could be the other project's.
 */
export function drivePlace(): DrivePlace | null {
  const { DATABASE_URL, SUPABASE_URL } = env();
  const projects = [databaseProject(DATABASE_URL), apiProject(SUPABASE_URL)];
  const live = process.env.VERCEL_ENV === "production";
  if (projects.every((project) => project === TEST_PROJECT)) return live ? null : "test";
  return live && projects.every((project) => project !== null && project === projects[0]) ? "live" : null;
}
