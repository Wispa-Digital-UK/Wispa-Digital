import type { EditorLayoutProps } from "@/types/admin";

/** Main column + sidebar layout for editors. */
export function EditorLayout({ main, aside }: EditorLayoutProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">{main}</div>
      <aside className="space-y-6">{aside}</aside>
    </div>
  );
}
