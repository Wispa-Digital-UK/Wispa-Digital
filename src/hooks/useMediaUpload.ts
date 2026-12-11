"use client";

import { useCallback, useState } from "react";
import { uploadMediaFile } from "@/lib/media-upload";
import type { UploadProgress } from "@/types/admin";
import type { MediaItem } from "@/types/models/system";

/** Uploads files to Supabase Storage via signed URLs, then optimises and records them in the Media Library. */
export function useMediaUpload() {
  const [progress, setProgress] = useState<UploadProgress[]>([]);
  const [uploading, setUploading] = useState(false);

  const upload = useCallback(async (files: File[]): Promise<MediaItem[]> => {
    setUploading(true);
    setProgress(files.map((file) => ({ name: file.name, status: "uploading" })));
    const uploaded: MediaItem[] = [];

    await Promise.all(
      files.map(async (file, index) => {
        try {
          uploaded.push(
            await uploadMediaFile(file, (stage, progress) =>
              setProgress((current) => current.map((item, i) => (i === index ? { ...item, status: stage, progress } : item))),
            ),
          );
          setProgress((current) => current.map((item, i) => (i === index ? { ...item, status: "done" } : item)));
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upload failed.";
          setProgress((current) => current.map((item, i) => (i === index ? { ...item, status: "error", error: message } : item)));
        }
      }),
    );

    setUploading(false);
    return uploaded;
  }, []);

  const clear = useCallback(() => setProgress([]), []);

  return { upload, uploading, progress, clear };
}
