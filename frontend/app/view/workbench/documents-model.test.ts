import { describe, expect, it } from "vitest";
import {
    documentFields,
    documentFilename,
    fileJoin,
    fileParent,
    importDocument,
    restoreDocument,
    saveDocument,
    snapshotDocument,
    type DocumentRecord,
} from "./documents-model";

const Original: DocumentRecord = {
    id: "doc",
    createdAt: "2026-11-20T12:00:00.000Z",
    updatedAt: "2026-11-20T12:00:00.000Z",
    title: "Plan",
    body: "Original",
    tags: ["launch"],
    versions: [],
};

describe("document version lifecycle", () => {
    it("preserves the old body before edits and does not add history for unchanged saves", () => {
        const patch = saveDocument(
            Original,
            { title: "New plan", body: "Changed", tags: [] },
            "2026-11-20T13:00:00.000Z"
        );
        expect(patch.versions).toHaveLength(1);
        expect(patch.versions[0]).toMatchObject({
            title: "Plan",
            body: "Original",
            tags: ["launch"],
            savedAt: "2026-11-20T13:00:00.000Z",
        });
        expect(saveDocument(Original, documentFields(Original)).versions).toHaveLength(0);
        expect(Original.versions).toEqual([]);
    });

    it("restores a named version while preserving the current content for recovery", () => {
        const current = { ...Original, body: "Current work", versions: [snapshotDocument(Original, "Release draft")] };
        const restored = restoreDocument(current, current.versions[0].id);
        expect(restored.body).toBe("Original");
        expect(restored.versions[0]).toMatchObject({ body: "Current work", name: "Before restore" });
        expect(current.body).toBe("Current work");
        expect(() => restoreDocument(current, "missing")).toThrow("no longer available");
    });

    it("caps history, validates text, and normalizes user tags", () => {
        const doc = { ...Original, versions: Array.from({ length: 25 }, () => snapshotDocument(Original, "Older")) };
        expect(saveDocument(doc, { ...documentFields(doc), body: "Next" }).versions).toHaveLength(20);
        expect(documentFields({ title: " Plan ", tags: ["one", " one ", ""], body: "# Plan" })).toEqual({
            title: "Plan",
            tags: ["one"],
            body: "# Plan",
        });
        expect(() => documentFields({ title: " " })).toThrow("title");
        expect(() => documentFields({ title: "Huge", body: "x".repeat(150_001) })).toThrow("limit");
        expect(() => importDocument("binary\u0000", "bad.txt")).toThrow("plain text");
        expect(importDocument("# Read me", "readme.md")).toMatchObject({ title: "readme", body: "# Read me" });
        expect(documentFilename("some/path:doc")).toBe("some-path-doc.md");
    });
});

it("joins only valid filesystem child names and preserves root navigation", () => {
    expect(fileJoin("/tmp/", "note.md")).toBe("/tmp/note.md");
    expect(fileJoin("~", "notes")).toBe("~/notes");
    expect(fileParent("/")).toBe("/");
    expect(fileParent("/tmp/notes/")).toBe("/tmp");
    expect(fileParent("~/notes")).toBe("~");
    expect(() => fileJoin("/tmp", "../secret")).toThrow("Invalid file name");
});
