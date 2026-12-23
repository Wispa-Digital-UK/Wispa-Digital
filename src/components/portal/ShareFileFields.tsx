"use client";

import { FileUploadField, SelectField, TextField } from "@/components/admin/fields";
import { PROJECT_FILE_ACCEPT, PROJECT_FILE_RULES } from "@/config/projects";
import { uploadSharedFile } from "@/lib/share-upload";
import type { ShareFileFieldsProps } from "@/types/portal";

/** A file the client shares with the team: the file, the project it is for and, if they like, a title. */
export function ShareFileFields({ projects }: ShareFileFieldsProps) {
  return (
    <>
      <FileUploadField label="File" rules={PROJECT_FILE_RULES} accept={PROJECT_FILE_ACCEPT} upload={uploadSharedFile} />
      {projects.length > 1 ? (
        <SelectField name="projectId" label="Project" options={projects} emptyLabel="Choose a project" required />
      ) : (
        <input type="hidden" name="projectId" value={projects[0]?.value ?? ""} />
      )}
      <TextField name="title" label="Title" hint="Optional. The file's name is used if you leave it empty." maxLength={160} autoComplete="off" placeholder="Brand guidelines" />
    </>
  );
}
