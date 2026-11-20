// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { WorkRecord } from "./workbench-types";

export type DocumentVersion = {
    id: string;
    name: string;
    savedAt: string;
    title: string;
    body: string;
    tags: string[];
};
export type DocumentRecord = WorkRecord & { title: string; body: string; tags: string[]; versions: DocumentVersion[] };
export type DocumentFields = Pick<DocumentRecord, "title" | "body" | "tags">;
const MaxBodyLength = 150_000;
const MaxHistory = 20;

export function documentFields(input: Partial<DocumentFields>): DocumentFields {
    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (!title) throw new Error("Enter a document title.");
    if (title.length > 300) throw new Error("Keep the title under 300 characters.");
    const body = typeof input.body === "string" ? input.body : "";
    if (body.length > MaxBodyLength) throw new Error("This document exceeds the 150,000 character limit.");
    const tags = Array.isArray(input.tags)
        ? [
              ...new Set(
                  input.tags
                      .filter((tag) => typeof tag === "string")
                      .map((tag) => tag.trim())
                      .filter(Boolean)
              ),
          ].slice(0, 20)
        : [];
    return { title, body, tags };
}

export function snapshotDocument(
    document: DocumentRecord,
    name: string,
    now = new Date().toISOString()
): DocumentVersion {
    return { id: crypto.randomUUID(), name: name.trim() || "Saved version", savedAt: now, ...documentFields(document) };
}

export function saveDocument(document: DocumentRecord, fields: DocumentFields, now?: string): Partial<DocumentRecord> {
    const normalized = documentFields(fields);
    const changed =
        normalized.title !== document.title ||
        normalized.body !== document.body ||
        JSON.stringify(normalized.tags) !== JSON.stringify(document.tags);
    return {
        ...normalized,
        versions: changed
            ? [snapshotDocument(document, "Before edit", now), ...(document.versions ?? [])].slice(0, MaxHistory)
            : (document.versions ?? []),
    };
}

export function restoreDocument(document: DocumentRecord, versionId: string, now?: string): Partial<DocumentRecord> {
    const version = document.versions?.find((entry) => entry.id === versionId);
    if (!version) throw new Error("This version is no longer available.");
    return {
        ...documentFields(version),
        versions: [snapshotDocument(document, "Before restore", now), ...document.versions].slice(0, MaxHistory),
    };
}

export function importDocument(text: string, filename: string): DocumentFields {
    if (text.includes("\u0000")) throw new Error("Choose a Markdown or plain text document.");
    return documentFields({
        title: filename.replace(/\.(?:md|markdown|txt)$/i, "") || "Imported document",
        body: text,
        tags: [],
    });
}

export function documentFilename(title: string): string {
    return `${title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").slice(0, 120) || "document"}.md`;
}

export function fileParent(path: string): string {
    if (/^\/+$/u.test(path)) return "/";
    const trimmed = path.replace(/\/+$/, "");
    if (trimmed === "~" || !trimmed.includes("/")) return "~";
    return trimmed.slice(0, trimmed.lastIndexOf("/")) || "/";
}

export function fileJoin(directory: string, name: string): string {
    if (!name || [".", ".."].includes(name) || /[\\/\u0000]/.test(name)) throw new Error("Invalid file name.");
    return `${directory.replace(/\/+$/, "")}/${name}`;
}
