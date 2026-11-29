// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import { newFormDraft, newFormField } from "./forms-model";
import { commandWorkbench } from "./workbench-agent";
import { getWorkCollectionStore } from "./workbench-store";

function query(collection: string, id: string, scope = "agent-tests"): any {
    return commandWorkbench({ action: "query", collection, id }, scope);
}
function save(collection: string, id: string, fields: object, expectedUpdatedAt?: string, scope = "agent-tests"): any {
    return commandWorkbench({ action: "save", collection, id, fields, expectedUpdatedAt }, scope);
}

describe("workspace agent record workflows", () => {
    beforeEach(() => localStorage.clear());

    it("uses app-wide tasks and workspace-scoped documents", () => {
        save("tasks", "agent-task", { title: "Ship", priority: "High" }, undefined, "one");
        expect(query("tasks", "agent-task", "two").record.title).toBe("Ship");
        save("documents", "private-doc", { title: "Brief", body: "Workspace one" }, undefined, "one");
        expect(() => query("documents", "private-doc", "two")).toThrow("not found");
    });

    it("rejects blind overwrites, stale revisions and identity spoofing", () => {
        const first = save("tasks", "agent-task", { title: "Ship" }).record;
        expect(() => save("tasks", "agent-task", { title: "Overwrite" })).toThrow("Read it again");
        expect(() => save("tasks", "agent-task", { title: "Overwrite" }, "stale")).toThrow("Read it again");
        expect(() => save("tasks", "spoof", { title: "Spoof", createdAt: first.createdAt })).toThrow("Identity");
        expect(query("tasks", "agent-task").record.title).toBe("Ship");
    });

    it("merges updates and preserves document history", () => {
        const first = save("documents", "history-doc", { title: "Brief", body: "Original", tags: ["launch"] }).record;
        save("documents", first.id, { body: "Updated" }, first.updatedAt);
        const updated = query("documents", first.id).record;
        expect(updated.title).toBe("Brief");
        expect(updated.tags).toEqual(["launch"]);
        expect(updated.versions[0].body).toBe("Original");
    });

    it("lists compact summaries with pagination and exact reads for content", () => {
        save("documents", "summary-a", { title: "A", body: "Sensitive body" });
        save("documents", "summary-b", { title: "B", body: "Other body" });
        const page: any = commandWorkbench({ action: "query", collection: "documents", limit: 1 }, "agent-tests");
        expect(page.total).toBe(2);
        expect(page.nextOffset).toBe(1);
        expect(page.items[0]).not.toHaveProperty("body");
        expect(query("documents", "summary-a").record.body).toBe("Sensitive body");
    });

    it("rejects secrets, unknown collections and linked-record deletion", () => {
        expect(() => commandWorkbench({ action: "query", collection: "passwords" }, "agent-tests")).toThrow();
        const project = save("projects", "linked-project", { title: "Project" }).record;
        expect(() =>
            commandWorkbench(
                { action: "delete", collection: "projects", id: project.id, expectedUpdatedAt: project.updatedAt },
                "agent-tests"
            )
        ).toThrow("linked records");
        expect(() => save("bookings", "fake-booking", { status: "confirmed" })).toThrow("UI workflow");
    });

    it("validates sheets and dates before writing", () => {
        expect(() =>
            save("calendar-events", "invalid-event", {
                summary: "Meeting",
                start: "2026-11-21T13:00:00Z",
                end: "2026-11-21T12:00:00Z",
            })
        ).toThrow("end must follow");
        expect(() =>
            save("spreadsheets", "invalid-sheet", {
                title: "Budget",
                sheets: [{ id: "s", name: "Sheet", rows: 1, columns: 1, cells: { B2: "invalid" } }],
            })
        ).toThrow("Invalid sheet cell");
        expect(getWorkCollectionStore("spreadsheets", "agent-tests").snapshot().records).toHaveLength(0);
    });

    it("publishes versioned forms, preserves publication during draft edits, and deduplicates responses", () => {
        const field = { ...newFormField("email"), id: "email", label: "Email", required: true };
        const saved = save("forms", "agent-form", {
            draft: { ...newFormDraft(), title: "Signup", fields: [field] },
        }).record;
        const published: any = commandWorkbench(
            { action: "form", operation: "publish", id: saved.id, expectedUpdatedAt: saved.updatedAt },
            "agent-tests"
        );
        save("forms", saved.id, { draft: { ...published.draft, title: "Draft edits" } }, published.updatedAt);
        expect(query("forms", saved.id).record.published.schema.title).toBe("Signup");
        const submission = {
            action: "form",
            operation: "submit",
            id: saved.id,
            version: 1,
            requestId: "submission-1",
            answers: { email: "person@example.com" },
        };
        const first: any = commandWorkbench(submission, "agent-tests");
        expect(commandWorkbench(submission, "agent-tests")).toEqual(first);
        expect(getWorkCollectionStore("form-responses", "agent-tests").snapshot().records).toHaveLength(1);
        expect(() =>
            commandWorkbench({ ...submission, requestId: "invalid", answers: { email: "invalid" } }, "agent-tests")
        ).toThrow("highlighted");
    });

    it("requires a fresh revision to delete and acknowledges open dispatch accurately", () => {
        const saved = save("documents", "remove-doc", { title: "Remove" }).record;
        commandWorkbench(
            { action: "delete", collection: "documents", id: saved.id, expectedUpdatedAt: saved.updatedAt },
            "agent-tests"
        );
        expect(() => query("documents", saved.id)).toThrow("not found");
        expect(commandWorkbench({ action: "open", section: "vault" }, "agent-tests")).toMatchObject({
            requested: true,
        });
        expect(() => commandWorkbench({ action: "open", section: "made-up" }, "agent-tests")).toThrow("Unknown");
    });
});
