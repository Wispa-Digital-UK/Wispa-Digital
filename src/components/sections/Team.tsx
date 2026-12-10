import { TeamGrid } from "@/components/sections/TeamGrid";
import { listPublishedTeam } from "@/services/team";
import type { SectionProps } from "@/types/page-builder";

/**
 * The published team, from Team in the admin. A server component: the list is read (cached) and rendered
 * on the server, so it adds no JavaScript to the page. Renders nothing until something is published.
 */
export default async function Team({ n, content }: SectionProps<"team">) {
  const members = await listPublishedTeam();
  return members.length ? <TeamGrid n={n} content={content} members={members} /> : null;
}
