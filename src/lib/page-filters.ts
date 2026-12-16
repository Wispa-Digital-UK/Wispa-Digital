import type { PageFilter, PageListItem } from "@/types/admin";

/** The Pages list's filter choices, in menu order. */
export const pageFilterOptions: { value: PageFilter; label: string }[] = [
  { value: "all", label: "All pages" },
  { value: "customized", label: "Customized" },
  { value: "default", label: "Default layout" },
  { value: "hidden", label: "Has hidden sections" },
];

const inFilter: Record<PageFilter, (page: PageListItem) => boolean> = {
  all: () => true,
  customized: (page) => page.customized,
  default: (page) => !page.customized,
  hidden: (page) => page.hidden > 0,
};

/** The pages in the chosen filter whose title, path or description holds the search text (case ignored). */
export function filterPages(pages: PageListItem[], query: string, filter: PageFilter): PageListItem[] {
  const needle = query.trim().toLowerCase();
  return pages.filter(
    (page) => inFilter[filter](page) && (!needle || `${page.title} ${page.path} ${page.description}`.toLowerCase().includes(needle)),
  );
}

export function isPageFilter(value: string): value is PageFilter {
  return Object.hasOwn(inFilter, value);
}
