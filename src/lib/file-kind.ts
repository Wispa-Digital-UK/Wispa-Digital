import type { FileKind } from "@/types/portal";

const byExtension: Record<string, FileKind> = {
  pdf: "pdf",
  png: "image",
  jpg: "image",
  jpeg: "image",
  webp: "image",
  mp4: "video",
  mov: "video",
  webm: "video",
  doc: "document",
  docx: "document",
  txt: "document",
  xls: "sheet",
  xlsx: "sheet",
  csv: "sheet",
  ppt: "slides",
  pptx: "slides",
  zip: "archive",
};

/** What kind of file it is, for its icon and whether it can show a preview: from its MIME type when known, else its name. */
export function fileKind(filename: string, mimeType?: string | null): FileKind {
  const type = mimeType?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (type === "application/pdf") return "pdf";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  const extension = filename.includes(".") ? filename.split(".").pop()!.toLowerCase() : "";
  return byExtension[extension] ?? "other";
}
