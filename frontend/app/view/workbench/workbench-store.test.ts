// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { WorkbenchCollectionStore, useWorkRecords, workCollectionPrefix } from "./workbench-store";
import type { WorkRecord, WorkRecords } from "./workbench-types";

type Note = WorkRecord & { title: string; details?: { text: string } };

function memoryStorage() {
    const entries = new Map<string, string>();
    return {
        get length() {
            return entries.size;
        },
        key: (index: number) => [...entries.keys()][index] ?? null,
        getItem: (key: string) => entries.get(key) ?? null,
        setItem: (key: string, value: string) => void entries.set(key, value),
        removeItem: (key: string) => void entries.delete(key),
    };
}

function makeStore(storage = memoryStorage(), scope = "workspace-1") {
    let revision = 0;
    return new WorkbenchCollectionStore<Note>(
        "notes",
        scope,
        () => storage,
        () => `2026-11-20T12:00:0${revision++}.000Z`,
        () => "note-1"
    );
}

describe("workbench local records", () => {
    it("starts empty, persists user records, and preserves identity across edits and reloads", () => {
        const storage = memoryStorage();
        const store = makeStore(storage);
        expect(store.snapshot()).toEqual({ records: [], error: "" });
        const first = store.upsert({ title: "Planning", details: { text: "Initial" } });
        const updated = store.upsert({ id: first.id, title: "Release planning" });
        expect(updated.createdAt).toBe(first.createdAt);
        expect(updated.updatedAt).not.toBe(first.updatedAt);
        expect(updated.details.text).toBe("Initial");
        expect(makeStore(storage).snapshot().records).toEqual([updated]);
        store.remove(first.id);
        expect(makeStore(storage).snapshot().records).toEqual([]);
    });

    it("isolates collections and scopes even when their names contain separators", () => {
        const storage = memoryStorage();
        makeStore(storage, "team:notes").upsert({ title: "Team" });
        expect(makeStore(storage, "team").snapshot().records).toEqual([]);
        expect(workCollectionPrefix("b:c", "a")).not.toBe(workCollectionPrefix("c", "a:b"));
        expect(new WorkbenchCollectionStore("other", "team:notes", () => storage).snapshot().records).toEqual([]);
    });

    it("retains unrelated writes from another window and merges against the persisted latest record", () => {
        const storage = memoryStorage();
        const first = makeStore(storage);
        const second = makeStore(storage);
        first.upsert({ id: "a", title: "First" });
        second.upsert({ id: "b", title: "Second" });
        second.upsert({ id: "a", details: { text: "Edited in another window" } });
        first.upsert({ id: "a", title: "Renamed" });
        const saved = makeStore(storage).snapshot().records;
        expect(saved).toHaveLength(2);
        expect(saved.find((record) => record.id === "a")).toMatchObject({
            title: "Renamed",
            details: { text: "Edited in another window" },
        });
    });

    it("keeps successful data and notifies subscribers when a quota failure prevents saving or deleting", () => {
        const storage = memoryStorage();
        const store = makeStore(storage);
        store.upsert({ title: "Saved" });
        let notifications = 0;
        const unsubscribe = store.subscribe(() => notifications++);
        storage.setItem = () => {
            throw new Error("Storage quota exceeded");
        };
        expect(() => store.upsert({ id: "note-1", title: "Unsaved" })).toThrow("Storage quota exceeded");
        expect(store.snapshot().records[0].title).toBe("Saved");
        expect(store.snapshot().error).toBe("Storage quota exceeded");
        expect(notifications).toBe(1);
        storage.removeItem = () => {
            throw new Error("Storage unavailable");
        };
        expect(() => store.remove("note-1")).toThrow("Storage unavailable");
        expect(store.snapshot().records).toHaveLength(1);
        unsubscribe();
    });

    it("does not replace corrupt saved data with an empty successful write", () => {
        const storage = memoryStorage();
        const key = `${workCollectionPrefix("notes", "workspace-1")}broken`;
        storage.setItem(key, "{broken");
        const store = makeStore(storage);
        expect(store.snapshot().error).toBeTruthy();
        expect(() => store.upsert({ title: "New" })).toThrow();
        expect(storage.getItem(key)).toBe("{broken");
        expect(storage.length).toBe(1);
    });

    it("reports unavailable storage and keeps snapshots immutable and stable for React subscribers", () => {
        const inaccessible = new WorkbenchCollectionStore("notes", "workspace-1", () => {
            throw new Error("Storage access denied");
        });
        expect(inaccessible.snapshot().error).toBe("Storage access denied");
        const store = makeStore();
        const input = { title: "Note", details: { text: "Stored" } };
        store.upsert(input);
        input.details.text = "External mutation";
        const snapshot = store.snapshot();
        expect(snapshot.records[0].details.text).toBe("Stored");
        expect(Object.isFrozen(snapshot.records[0].details)).toBe(true);
        store.reload();
        expect(store.snapshot()).toBe(snapshot);
    });

    it("rejects oversize and invalid records without claiming they were saved", () => {
        const store = makeStore();
        expect(() => store.upsert({ id: "", title: "Invalid" })).toThrow("record ID");
        expect(() => store.upsert({ title: "x".repeat(1024 * 1024) })).toThrow("1 MB");
        expect(store.snapshot().records).toEqual([]);
        expect(() => new WorkbenchCollectionStore("passwords")).toThrow("credential storage");
        expect(() => new WorkbenchCollectionStore("vault-items")).toThrow("credential storage");
    });

    it("shares edits across mounted views and refreshes them when another window writes", async () => {
        (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
        const container = document.createElement("div");
        const root = createRoot(container);
        const views: Record<string, WorkRecords<Note>> = {};
        function View({ id }: { id: string }) {
            const value = useWorkRecords<Note>("notes", "mounted-views");
            views[id] = value;
            return createElement("p", null, value.records.map((record) => record.title).join(","));
        }
        try {
            await act(async () => {
                root.render(
                    createElement("div", null, createElement(View, { id: "a" }), createElement(View, { id: "b" }))
                );
            });
            await act(async () => {
                views.a.upsert({ id: "shared", title: "Shared note" });
            });
            expect(views.a.records).toBe(views.b.records);
            const key = `${workCollectionPrefix("notes", "mounted-views")}shared`;
            const next = { ...views.a.records[0], title: "Edited elsewhere" };
            await act(async () => {
                localStorage.setItem(key, JSON.stringify(next));
                window.dispatchEvent(new StorageEvent("storage", { key, storageArea: localStorage }));
            });
            expect(views.a.records[0].title).toBe("Edited elsewhere");
            expect(container.textContent).toBe("Edited elsewhereEdited elsewhere");
        } finally {
            await act(async () => root.unmount());
            localStorage.removeItem(`${workCollectionPrefix("notes", "mounted-views")}shared`);
            Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
        }
    });
});
