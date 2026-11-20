// @vitest-environment jsdom
import { expect, it } from "vitest";
import { CallAudioStore } from "./calls-storage";

function memoryIndexedDB() {
    const rows = new Map<string, Blob>();
    let created = false;
    let failCommit = false;
    const factory = {
        open: () => {
            const request: any = {};
            request.result = {
                objectStoreNames: { contains: () => created },
                createObjectStore: () => {
                    created = true;
                },
                close: () => {},
                transaction: () => {
                    const transaction: any = { error: null };
                    const operation = (action: string, key: string, value?: Blob) => {
                        const result: any = {};
                        queueMicrotask(() => {
                            result.result = action === "get" ? rows.get(key) : key;
                            result.onsuccess?.();
                            queueMicrotask(() => {
                                if (failCommit) {
                                    failCommit = false;
                                    transaction.error = new Error("Disk quota exceeded");
                                    transaction.onabort?.();
                                    return;
                                }
                                if (action === "put") rows.set(key, value);
                                if (action === "delete") rows.delete(key);
                                transaction.oncomplete?.();
                            });
                        });
                        return result;
                    };
                    transaction.objectStore = () => ({
                        get: (key: string) => operation("get", key),
                        put: (value: Blob, key: string) => operation("put", key, value),
                        delete: (key: string) => operation("delete", key),
                    });
                    return transaction;
                },
            };
            queueMicrotask(() => {
                if (!created) request.onupgradeneeded?.();
                request.onsuccess?.();
            });
            return request;
        },
    } as unknown as IDBFactory;
    return {
        factory,
        fail: () => {
            failCommit = true;
        },
    };
}

it("persists audio blobs separately from metadata across store instances and workspace scopes", async () => {
    const memory = memoryIndexedDB();
    const store = new CallAudioStore(() => memory.factory);
    const blob = new Blob(["actual audio bytes"], { type: "audio/webm" });
    await store.put("workspace:a", "recording:1", blob);
    const reopened = new CallAudioStore(() => memory.factory);
    expect((await reopened.get("workspace:a", "recording:1")).size).toBe(blob.size);
    expect(await reopened.get("workspace:b", "recording:1")).toBeUndefined();
    await reopened.remove("workspace:a", "recording:1");
    expect(await store.get("workspace:a", "recording:1")).toBeUndefined();
});

it("rejects failed transactions and preserves previously committed audio", async () => {
    const memory = memoryIndexedDB();
    const store = new CallAudioStore(() => memory.factory);
    await store.put("scope", "recording", new Blob(["original"]));
    memory.fail();
    await expect(store.put("scope", "recording", new Blob(["replacement"]))).rejects.toThrow("quota");
    expect((await store.get("scope", "recording")).size).toBe(8);
    memory.fail();
    await expect(store.remove("scope", "recording")).rejects.toThrow("quota");
    expect(await store.get("scope", "recording")).toBeDefined();
    await expect(new CallAudioStore(() => undefined).get("scope", "recording")).rejects.toThrow("unavailable");
});
