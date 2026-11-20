import type { WorkRecord } from "./workbench-types";

export const AppTaskScope = "kronos-app-tasks";
const SharedCollections = new Set(["tasks", "projects", "task-saved-views"]);
const Prefix = "kronos:workbench:v1:";
const MigrationPrefix = "kronos:task-migration:v1:";
type TaskStorage = Pick<Storage, "getItem" | "setItem" | "key" | "length">;
type LegacyRecord = { key: string; scope: string; collection: string; record: WorkRecord };

export function taskCollectionScope(collection: string, scope: string) {
    return SharedCollections.has(collection) ? AppTaskScope : scope;
}

export function isSharedTaskCollection(collection: string) {
    return SharedCollections.has(collection);
}

function prefix(collection: string, scope: string) {
    return `${Prefix}${encodeURIComponent(scope)}:${encodeURIComponent(collection)}:`;
}

function hash(value: string) {
    let result = 2166136261;
    for (let index = 0; index < value.length; index++) result = Math.imul(result ^ value.charCodeAt(index), 16777619);
    return (result >>> 0).toString(16);
}

function decodeKey(key: string) {
    if (!key.startsWith(Prefix)) return;
    const parts = key.slice(Prefix.length).split(":");
    if (parts.length !== 3) return;
    try {
        const [scope, collection, id] = parts.map(decodeURIComponent);
        return { scope, collection, id };
    } catch {
        return;
    }
}

function isRecord(value: unknown, id: string): value is WorkRecord {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const item = value as WorkRecord;
    return (
        item.id === id &&
        typeof item.createdAt === "string" &&
        typeof item.updatedAt === "string" &&
        Number.isFinite(Date.parse(item.createdAt)) &&
        Number.isFinite(Date.parse(item.updatedAt))
    );
}

function collectLegacy(storage: TaskStorage, projects: Map<string, string>) {
    const records: LegacyRecord[] = [];
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index))
        .filter(Boolean)
        .sort();
    for (const key of keys) {
        const decoded = decodeKey(key);
        if (
            !decoded ||
            decoded.scope === AppTaskScope ||
            !["tasks", "projects", "saved-views"].includes(decoded.collection)
        )
            continue;
        const migratedId = storage.getItem(`${MigrationPrefix}${encodeURIComponent(key)}`);
        if (migratedId) {
            if (decoded.collection === "projects") projects.set(`${decoded.scope}\n${decoded.id}`, migratedId);
            continue;
        }
        const raw = storage.getItem(key);
        if (raw == null) continue;
        let record: WorkRecord;
        try {
            record = JSON.parse(raw);
        } catch {
            if (decoded.collection === "saved-views") continue;
            throw new Error(
                `Could not migrate saved ${decoded.collection} from ${decoded.scope}. The original records were kept.`
            );
        }
        if (decoded.collection === "saved-views" && !["tasks", "projects"].includes(String(record?.target))) continue;
        if (!isRecord(record, decoded.id))
            throw new Error(
                `Could not migrate saved ${decoded.collection} from ${decoded.scope}. The original records were kept.`
            );
        records.push({ key, ...decoded, record });
    }
    return records;
}

function migrateRecord(storage: TaskStorage, entry: LegacyRecord, projectIds: Map<string, string>) {
    const collection = entry.collection === "saved-views" ? "task-saved-views" : entry.collection;
    const marker = `${MigrationPrefix}${encodeURIComponent(entry.key)}`;
    const previousId = storage.getItem(marker);
    if (previousId) return previousId;
    const targetPrefix = prefix(collection, AppTaskScope);
    let id = entry.record.id;
    const original = storage.getItem(`${targetPrefix}${encodeURIComponent(id)}`);
    let existing: WorkRecord;
    if (original != null) existing = JSON.parse(original);
    if (existing && !(existing.legacyScope === entry.scope && existing.legacyId === entry.record.id)) {
        if (entry.collection === "saved-views" && entry.record.preferences) {
            if (existing.updatedAt >= entry.record.updatedAt) {
                storage.setItem(marker, id);
                return id;
            }
        } else id = `migrated-${hash(entry.scope + ":" + entry.record.id)}-${entry.record.id.slice(0, 180)}`;
    }
    let migrated = { ...entry.record, id, legacyScope: entry.scope, legacyId: entry.record.id } as WorkRecord;
    if (typeof migrated.projectId === "string" && migrated.projectId)
        migrated.projectId = projectIds.get(`${entry.scope}\n${migrated.projectId}`) || migrated.projectId;
    if (collection === "task-saved-views" && migrated.settings && typeof migrated.settings === "object") {
        const settings = migrated.settings as Record<string, unknown>;
        migrated = {
            ...migrated,
            settings: {
                ...settings,
                projectId: projectIds.get(`${entry.scope}\n${settings.projectId}`) || settings.projectId || "",
            },
        };
    }
    const targetKey = `${targetPrefix}${encodeURIComponent(id)}`;
    const priorCopy = storage.getItem(targetKey);
    if (priorCopy != null && id !== entry.record.id) {
        const prior = JSON.parse(priorCopy) as WorkRecord;
        if (prior.legacyScope !== entry.scope || prior.legacyId !== entry.record.id)
            throw new Error("Two saved task records have conflicting identities. The originals were kept.");
    }
    // Source keys stay as recovery copies; markers prevent deleted shared records from being resurrected.
    storage.setItem(targetKey, JSON.stringify(migrated));
    storage.setItem(marker, id);
    return id;
}

export function migrateWorkspaceTaskRecords(storage: TaskStorage) {
    const projects = new Map<string, string>();
    const entries = collectLegacy(storage, projects);
    for (const entry of entries.filter((entry) => entry.collection === "projects"))
        projects.set(`${entry.scope}\n${entry.record.id}`, migrateRecord(storage, entry, projects));
    for (const entry of entries.filter((entry) => entry.collection !== "projects"))
        migrateRecord(storage, entry, projects);
}
