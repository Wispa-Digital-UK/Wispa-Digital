import { ShowMoreList } from "@/components/ui/ShowMoreList";
import type { DocumentListProps } from "@/types/portal";
import { DocumentCard } from "./DocumentCard";

/** Files as a grid of cards: the newest six, and a button for the rest. */
export function DocumentList({ documents }: DocumentListProps) {
  return (
    <ShowMoreList
      noun="files"
      initial={6}
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      footerClassName="pt-4"
      items={documents.map((document) => (
        <DocumentCard key={document.id} document={document} />
      ))}
    />
  );
}
