import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/card";
import type { ProjectCardsProps } from "@/types/portal";
import { ProjectCard } from "./ProjectCard";

/** The client's projects as a grid of cards, or a friendly word when work hasn't started yet. */
export function ProjectCards({ projects }: ProjectCardsProps) {
  if (!projects.length) {
    return (
      <Card>
        <EmptyState title="No projects yet" description="We'll let you know here as soon as work starts." />
      </Card>
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </ul>
  );
}
