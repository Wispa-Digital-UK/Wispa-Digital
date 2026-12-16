import type { Metadata } from "next";
import { MediaLibraryScreen } from "@/components/admin/MediaLibraryScreen";

export const metadata: Metadata = { title: "Media library" };

/** System > Media library: the same library as Content > Media. */
export default function LibraryPage({ searchParams }: PageProps<"/admin/library">) {
  return <MediaLibraryScreen basePath="/admin/library" searchParams={searchParams} />;
}
