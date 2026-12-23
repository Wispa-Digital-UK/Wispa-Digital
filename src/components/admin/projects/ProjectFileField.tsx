"use client";

import { FileUploadField } from "@/components/admin/fields";
import { PROJECT_FILE_ACCEPT, PROJECT_FILE_RULES } from "@/config/projects";
import { uploadProjectFile } from "@/lib/project-upload";
import type { ProjectFileFieldProps } from "@/types/admin";

/** A deliverable's or document's file, uploaded straight to the project's client folder. */
export function ProjectFileField({ projectId, kind, ...field }: ProjectFileFieldProps) {
  return <FileUploadField {...field} rules={PROJECT_FILE_RULES} accept={PROJECT_FILE_ACCEPT} upload={(file) => uploadProjectFile(projectId, kind, file)} />;
}
