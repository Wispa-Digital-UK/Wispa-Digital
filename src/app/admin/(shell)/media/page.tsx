import type { Metadata } from "next";
import { MediaLibraryScreen } from "@/components/admin/MediaLibraryScreen";

export const metadata: Metadata = { title: "Media library" };

export default function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  return <MediaLibraryScreen basePath="/admin/media" searchParams={searchParams} />;
}
