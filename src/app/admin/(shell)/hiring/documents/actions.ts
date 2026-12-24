"use server";

import { refresh } from "next/cache";
import { formObject, runAction } from "@/lib/actions";
import { requireAdmin } from "@/lib/session";
import { parseId } from "@/lib/validations/actions";
import { documentDetailsSchema, documentReplaceSchema, documentTicketSchema, documentUploadSchema, folderSchema, moveSchema } from "@/lib/validations/hiring";
import {
  createDocumentUpload,
  createFolder,
  deleteDocument,
  deleteFolder,
  documentLink,
  moveDocument,
  moveFolder,
  replaceDocument,
  saveDocument,
  updateDocument,
  updateFolder,
} from "@/services/hr-documents";
import type { ActionResult, ActionState } from "@/types/actions";
import type { SignedUpload } from "@/types/services";

// HR files are private: nothing public to revalidate.

/** Makes a folder inside `parentId`, or at the top when it is empty. */
export async function createFolderAction(parentId: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await createFolder(actor, parentId ? parseId(parentId) : null, folderSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Folder made." };
  });
}

export async function updateFolderAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateFolder(actor, parseId(id), folderSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "Folder saved." };
  });
}

export async function moveFolderAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await moveFolder(actor, parseId(id), moveSchema.parse(formObject(formData)).folderId);
    refresh();
    return { ok: true, message: "Folder moved." };
  });
}

export async function deleteFolderAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteFolder(actor, parseId(id));
    return { ok: true, message: "Folder deleted." };
  });
}

/** A one-time link the browser uploads a file to, straight to private storage. */
export async function requestDocumentUploadAction(input: unknown): Promise<ActionResult<SignedUpload>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { folderId, filename } = documentTicketSchema.parse(input);
    return { ok: true, data: await createDocumentUpload(actor, folderId, filename) };
  });
}

export async function saveDocumentAction(folderId: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await saveDocument(actor, parseId(folderId), documentUploadSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "File uploaded." };
  });
}

export async function replaceDocumentAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await replaceDocument(actor, parseId(id), documentReplaceSchema.parse(formObject(formData)).file.path);
    refresh();
    return { ok: true, message: "New version uploaded." };
  });
}

export async function updateDocumentAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await updateDocument(actor, parseId(id), documentDetailsSchema.parse(formObject(formData)));
    refresh();
    return { ok: true, message: "File saved." };
  });
}

export async function moveDocumentAction(id: string, _state: ActionState, formData: FormData): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    const { folderId } = moveSchema.parse(formObject(formData));
    if (folderId === "root") return { ok: false, message: "Files live inside a folder. Pick one.", fieldErrors: { folderId: ["Pick a folder"] } };
    await moveDocument(actor, parseId(id), folderId);
    refresh();
    return { ok: true, message: "File moved." };
  });
}

export async function deleteDocumentAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    const actor = await requireAdmin();
    await deleteDocument(actor, parseId(id));
    return { ok: true, message: "File deleted." };
  });
}

/** A short-lived link to open or download a file, after the access check; each one is logged. */
export async function documentLinkAction(id: string, mode: "download" | "preview"): Promise<ActionResult<string>> {
  return runAction(async () => {
    const actor = await requireAdmin();
    return { ok: true, data: await documentLink(actor, parseId(id), mode === "preview" ? "preview" : "download") };
  });
}
