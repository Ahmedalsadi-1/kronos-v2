// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { useMemo, useSyncExternalStore } from "react";
import {
    AppTaskScope,
    isSharedTaskCollection,
    migrateWorkspaceTaskRecords,
    taskCollectionScope,
} from "./tasks-storage";
import type { WorkRecord, WorkRecords } from "./workbench-types";

export type { WorkbenchSectionProps, WorkRecord } from "./workbench-types";

const StoragePrefix = "kronos:workbench:v1:";
const MaxRecordBytes = 1024 * 1024;
const Stores = new Map<string, WorkbenchCollectionStore>();
const ReservedCollections = /^(?:passwords?|vault|credentials?|secrets?|tokens?)(?:$|[-_.])/i;
let listening = false;

type Snapshot<T extends WorkRecord> = { records: T[]; error: string };
type WorkStorage = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

function name(value: string, label: string): string {
    if (typeof value !== "string" || !value.trim() || value.length > 300) {
        throw new Error(`A ${label} between 1 and 300 characters is required.`);
    }
    return value;
}

export function workCollectionPrefix(collection: string, scope = "default"): string {
    name(collection, "collection");
    name(scope, "workspace scope");
    if (ReservedCollections.test(collection)) {
        throw new Error("Use KronOS credential storage for passwords and secrets, not workspace records.");
    }
    return `${StoragePrefix}${encodeURIComponent(taskCollectionScope(collection, scope))}:${encodeURIComponent(collection)}:`;
}

function message(error: unknown): string {
    return error instanceof Error ? error.message : "Workspace storage is unavailable.";
}

function validate(value: unknown, id: string): WorkRecord {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid workspace record.");
    const record = value as WorkRecord;
    if (
        record.id !== id ||
        typeof record.createdAt !== "string" ||
        typeof record.updatedAt !== "string" ||
        !Number.isFinite(Date.parse(record.createdAt)) ||
        !Number.isFinite(Date.parse(record.updatedAt))
    ) {
        throw new Error("A saved workspace record has invalid identity or timestamps.");
    }
    return record;
}

function freeze<T>(value: T): T {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
        for (const child of Object.values(value)) freeze(child);
        Object.freeze(value);
    }
    return value;
}

export class WorkbenchCollectionStore<T extends WorkRecord = WorkRecord> {
    readonly prefix: string;
    private state: Snapshot<T> = { records: [], error: "" };
    private listeners = new Set<() => void>();
    private fingerprint = "";
    private readFailed = false;

    constructor(
        private collection: string,
        scope = "default",
        private storage: () => WorkStorage = () => window.localStorage,
        private now: () => string = () => new Date().toISOString(),
        private makeId: () => string = () => crypto.randomUUID()
    ) {
        this.prefix = workCollectionPrefix(collection, scope);
        this.reload();
    }

    snapshot = (): Snapshot<T> => this.state;

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    private publish(records: T[], error = "") {
        const fingerprint = JSON.stringify(records);
        if (fingerprint === this.fingerprint && error === this.state.error) return;
        this.fingerprint = fingerprint;
        this.state = freeze({ records, error });
        for (const listener of this.listeners) listener();
    }

    reload = () => {
        try {
            const storage = this.storage();
            if (isSharedTaskCollection(this.collection)) migrateWorkspaceTaskRecords(storage);
            const records: T[] = [];
            for (let index = 0; index < storage.length; index++) {
                const key = storage.key(index);
                if (!key?.startsWith(this.prefix)) continue;
                const raw = storage.getItem(key);
                // Another window can remove a record between key enumeration and reading.
                if (raw == null) continue;
                if (raw.length > MaxRecordBytes) throw new Error("A saved workspace record exceeds the size limit.");
                const id = decodeURIComponent(key.slice(this.prefix.length));
                name(id, "record ID");
                records.push(validate(JSON.parse(raw), id) as T);
            }
            records.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
            this.readFailed = false;
            this.publish(records);
        } catch (error) {
            this.readFailed = true;
            this.publish(this.state.records, message(error));
        }
    };

    upsert = (patch: Partial<T> & { id?: string }): T => {
        try {
            this.reload();
            if (this.readFailed) throw new Error(this.state.error);
            const id = name(patch.id ?? this.makeId(), "record ID");
            const existing = this.state.records.find((record) => record.id === id);
            const timestamp = this.now();
            const next = {
                ...existing,
                ...patch,
                id,
                createdAt: existing?.createdAt ?? timestamp,
                updatedAt: timestamp,
            } as T;
            const serialized = JSON.stringify(next);
            if (serialized.length > MaxRecordBytes) throw new Error("A workspace record must be smaller than 1 MB.");
            const record = validate(JSON.parse(serialized), id) as T;
            // Per-record keys avoid overwriting unrelated writes from another window.
            this.storage().setItem(`${this.prefix}${encodeURIComponent(id)}`, serialized);
            this.publish(
                [...this.state.records.filter((item) => item.id !== id), record].sort(
                    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)
                )
            );
            return freeze(record);
        } catch (error) {
            this.publish(this.state.records, message(error));
            throw error;
        }
    };

    remove = (id: string): void => {
        try {
            name(id, "record ID");
            this.reload();
            if (this.readFailed) throw new Error(this.state.error);
            this.storage().removeItem(`${this.prefix}${encodeURIComponent(id)}`);
            this.publish(this.state.records.filter((record) => record.id !== id));
        } catch (error) {
            this.publish(this.state.records, message(error));
            throw error;
        }
    };
}

function listenForOtherWindows() {
    if (listening || typeof window === "undefined") return;
    listening = true;
    window.addEventListener("storage", (event) => {
        for (const store of Stores.values()) {
            if (
                event.key == null ||
                event.key.startsWith(store.prefix) ||
                (store.prefix.startsWith(`${StoragePrefix}${encodeURIComponent(AppTaskScope)}:`) &&
                    /:(?:tasks|projects|saved-views):/.test(event.key))
            )
                store.reload();
        }
    });
}

export function getWorkCollectionStore<T extends WorkRecord>(
    collection: string,
    scope = "default"
): WorkbenchCollectionStore<T> {
    const key = workCollectionPrefix(collection, scope);
    listenForOtherWindows();
    let store = Stores.get(key);
    if (!store) {
        store = new WorkbenchCollectionStore(collection, scope);
        Stores.set(key, store);
    }
    return store as WorkbenchCollectionStore<T>;
}

export function getWorkRecords<T extends WorkRecord>(collection: string, scope = "default"): T[] {
    return getWorkCollectionStore<T>(collection, scope).snapshot().records;
}

export function upsertWorkRecord<T extends WorkRecord>(
    collection: string,
    record: Partial<T> & { id?: string },
    scope = "default"
): T {
    return getWorkCollectionStore<T>(collection, scope).upsert(record);
}

export function removeWorkRecord(collection: string, id: string, scope = "default"): void {
    getWorkCollectionStore(collection, scope).remove(id);
}

export function subscribeWorkRecords(collection: string, listener: () => void, scope = "default"): () => void {
    return getWorkCollectionStore(collection, scope).subscribe(listener);
}

export function useWorkRecords<T extends WorkRecord>(collection: string, scope = "default"): WorkRecords<T> {
    const store = useMemo(() => getWorkCollectionStore<T>(collection, scope), [collection, scope]);
    const state = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);
    return useMemo(
        () => ({ records: state.records, error: state.error, upsert: store.upsert, remove: store.remove }),
        [state, store]
    );
}
