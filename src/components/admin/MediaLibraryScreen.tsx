import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { FilterTabs } from "@/components/admin/FilterTabs";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { Card } from "@/components/ui/card";
import { requirePermission } from "@/lib/session";
import { listHref } from "@/lib/url";
import { firstParam, parsePage } from "@/lib/utils";
import { listMedia } from "@/services/media";
import type { MediaLibraryScreenProps } from "@/types/admin";
import type { MediaKind } from "@/types/config";

/**
 * The media library page. Content > Media and System > Media library both render this one screen at their
 * own address, so the sidebar highlights the link that was used and there is one library to maintain.
 */
export async function MediaLibraryScreen({ basePath, searchParams }: MediaLibraryScreenProps) {
  const actor = await requirePermission("media:view");
  const params = await searchParams;
  const search = firstParam(params.q)?.trim().slice(0, 100) || undefined;
  const rawKind = firstParam(params.type);
  const kind: MediaKind | undefined = rawKind === "image" || rawKind === "video" ? rawKind : undefined;
  const page = parsePage(params.page);
  const result = await listMedia(actor, { page, search, kind });

  const href = (p: number) => listHref(basePath, { q: search, type: kind, page: p });
  const kindHref = (filter?: MediaKind) => listHref(basePath, { q: search, type: filter });

  return (
    <>
      <AdminPageHeader
        title="Media library"
        description="Every image and video used on the site. Images are optimised to WebP on upload; files live in Supabase Storage."
        actions={
          <form role="search" action={basePath} className="flex gap-2">
            {kind ? <input type="hidden" name="type" value={kind} /> : null}
            <label htmlFor="media-search" className="sr-only">
              Search media
            </label>
            <Input id="media-search" type="search" name="q" defaultValue={search} placeholder="Search files" className="w-56" />
          </form>
        }
      />
      <FilterTabs
        label="Filter media"
        className="mb-5 border-0 p-0 sm:p-0"
        tabs={[
          { label: "All", href: kindHref(), active: !kind },
          { label: "Images", href: kindHref("image"), active: kind === "image" },
          { label: "Videos", href: kindHref("video"), active: kind === "video" },
        ]}
      />
      <MediaLibrary key={`${search ?? ""}-${kind ?? ""}-${page}`} items={result.items} />
      {result.total > result.pageSize ? (
        <Card className="mt-6">
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={href} />
        </Card>
      ) : null}
    </>
  );
}
