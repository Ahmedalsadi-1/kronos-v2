// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

const DatabaseName = "kronos-workbench-recordings-v1";
const StoreName = "recordings";

export function callAudioKey(scope: string, id: string) {
    return `${encodeURIComponent(scope)}:${encodeURIComponent(id)}`;
}

export class CallAudioStore {
    constructor(private factory: () => IDBFactory = () => globalThis.indexedDB) {}

    private async open(): Promise<IDBDatabase> {
        const factory = this.factory();
        if (!factory) throw new Error("Persistent recording storage is unavailable in this browser.");
        return new Promise((resolve, reject) => {
            const request = factory.open(DatabaseName, 1);
            request.onupgradeneeded = () => {
                if (!request.result.objectStoreNames.contains(StoreName)) request.result.createObjectStore(StoreName);
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(new Error("Recording storage could not be opened."));
            request.onblocked = () =>
                reject(new Error("Another window is blocking recording storage. Close it and retry."));
        });
    }

    private async operation<T>(
        scope: string,
        id: string,
        mode: IDBTransactionMode,
        operation: (store: IDBObjectStore, key: string) => IDBRequest<T>
    ): Promise<T> {
        const database = await this.open();
        try {
            return await new Promise<T>((resolve, reject) => {
                const transaction = database.transaction(StoreName, mode);
                const request = operation(transaction.objectStore(StoreName), callAudioKey(scope, id));
                transaction.oncomplete = () => resolve(request.result);
                transaction.onabort = () =>
                    reject(
                        new Error(
                            transaction.error?.message ||
                                "Recording storage transaction was aborted. Nothing was saved."
                        )
                    );
                transaction.onerror = () =>
                    reject(
                        new Error(transaction.error?.message || "Recording storage failed. Check available disk space.")
                    );
                request.onerror = () =>
                    reject(new Error(request.error?.message || "Recording storage operation failed."));
            });
        } finally {
            database.close();
        }
    }

    async put(scope: string, id: string, audio: Blob): Promise<void> {
        if (!audio.size) throw new Error("The recording contains no audio.");
        await this.operation(scope, id, "readwrite", (store, key) => store.put(audio, key));
    }
    async get(scope: string, id: string): Promise<Blob | undefined> {
        const result = await this.operation<Blob>(scope, id, "readonly", (store, key) => store.get(key));
        if (result != null && !(result instanceof Blob)) throw new Error("Saved recording data is invalid.");
        return result;
    }
    async remove(scope: string, id: string): Promise<void> {
        await this.operation(scope, id, "readwrite", (store, key) => store.delete(key));
    }
}

export const callAudioStore = new CallAudioStore();
