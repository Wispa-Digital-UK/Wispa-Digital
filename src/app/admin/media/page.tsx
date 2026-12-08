import type { Metadata } from "next";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { requirePermission } from "@/lib/session";
import { firstParam, parsePage } from "@/lib/utils";
import { listMedia } from "@/services/media";

export const metadata: Metadata = { title: "Media library" };

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  const actor = await requirePermission("media:manage");
  const params = await searchParams;
  const search = firstParam(params.q)?.trim().slice(0, 100) || undefined;
  const page = parsePage(params.page);
  const result = await listMedia(actor, { page, search });

  const href = (p: number) => {
    const query = new URLSearchParams();
    if (search) query.set("q", search);
    if (p > 1) query.set("page", String(p));
    const qs = query.toString();
    return `/admin/media${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <AdminPageHeader
        title="Media library"
        description="Every image used on the site. Files are stored in Supabase Storage and picked from any image field."
        actions={
          <form role="search" action="/admin/media" className="flex gap-2">
            <label htmlFor="media-search" className="sr-only">
              Search media
            </label>
            <Input id="media-search" type="search" name="q" defaultValue={search} placeholder="Search files" className="w-56" />
          </form>
        }
      />
      <MediaLibrary key={`${search ?? ""}-${page}`} items={result.items} />
      {result.total > result.pageSize ? (
        <Card className="mt-6">
          <Pagination page={result.page} pageSize={result.pageSize} total={result.total} hrefFor={href} />
        </Card>
      ) : null}
    </>
  );
}
