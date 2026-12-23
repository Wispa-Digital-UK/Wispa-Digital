import { formatBytes } from "@/lib/utils";
import type { UploadRules } from "@/types/services";

/** Types by extension, for files the browser can't name (it sends "" or a generic type for some of them). */
const typesByExtension: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain",
  csv: "text/csv",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  zip: "application/zip",
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

/** The type a file is sent as: the browser's when it's one storage takes, else the one its extension says. */
export function uploadType(file: Pick<File, "name" | "type">, rules?: UploadRules): string {
  if (file.type && (!rules || rules.types.includes(file.type))) return file.type;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  return typesByExtension[extension] ?? (file.type || "application/octet-stream");
}

/** Why a file can't be uploaded under these rules, or null when it's fine. Checked before uploading, so nobody waits for a refusal. */
export function fileProblem(file: Pick<File, "name" | "type" | "size">, rules: UploadRules): string | null {
  if (!rules.types.includes(uploadType(file, rules))) return `${file.name} isn't a type we can take. Use ${rules.kinds}.`;
  if (file.size > rules.maxBytes) return `${file.name} is ${formatBytes(file.size)}. Files can be up to ${formatBytes(rules.maxBytes)}.`;
  if (file.size === 0) return `${file.name} is empty. Choose the file again.`;
  return null;
}
