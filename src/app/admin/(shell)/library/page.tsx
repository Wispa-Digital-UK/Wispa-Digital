import { permanentRedirect } from "next/navigation";
import { listHref } from "@/lib/url";
import { firstParam } from "@/lib/utils";

/** The old System > Media library address. There is one library now, under Content > Media; old links and bookmarks land there. */
export default async function LibraryPage({ searchParams }: PageProps<"/admin/library">) {
  const params = await searchParams;
  permanentRedirect(listHref("/admin/media", { q: firstParam(params.q), type: firstParam(params.type), page: firstParam(params.page) }));
}
