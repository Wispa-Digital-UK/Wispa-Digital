import type { DocumentListProps } from "@/types/portal";
import { DocumentCard } from "./DocumentCard";

/** Files as a grid of cards. */
export function DocumentList({ documents }: DocumentListProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {documents.map((document) => (
        <DocumentCard key={document.id} document={document} />
      ))}
    </ul>
  );
}
