// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { normalizeTask, type TaskRecord } from "./tasks-model";
import { AppTaskScope, migrateWorkspaceTaskRecords } from "./tasks-storage";
import {
    getWorkCollectionStore,
    getWorkRecords,
    removeWorkRecord,
    upsertWorkRecord,
    workCollectionPrefix,
} from "./workbench-store";

function legacyKey(scope: string, collection: string, id: string) {
    return `kronos:workbench:v1:${encodeURIComponent(scope)}:${collection}:${encodeURIComponent(id)}`;
}
function record(id: string, title: string, patch = {}) {
    return {
        id,
        createdAt: "2026-11-20T12:00:00Z",
        updatedAt: "2026-11-20T12:00:00Z",
        ...normalizeTask({ title }),
        ...patch,
    };
}

beforeEach(() => {
    localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null, storageArea: localStorage }));
});

describe("app-wide task records", () => {
    it("ignores malformed encoded storage keys without hiding valid tasks", () => {
        localStorage.setItem("kronos:workbench:v1:%E0%A4%A:notes:unrelated", "{}");
        localStorage.setItem("kronos:workbench:v1:old:tasks:%broken", "{}");
        const task = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "Still available" }), "workspace-a");
        expect(getWorkRecords("tasks", "workspace-b")).toEqual([task]);
        expect(getWorkCollectionStore("tasks").snapshot().error).toBe("");
    });
    it("shares one canonical task and project collection across workspaces while other data remains isolated", () => {
        const task = upsertWorkRecord<TaskRecord>("tasks", normalizeTask({ title: "App-wide task" }), "workspace-a");
        expect(getWorkRecords<TaskRecord>("tasks", "workspace-b")).toEqual([task]);
        const project = upsertWorkRecord<TaskRecord>(
            "projects",
            normalizeTask({ title: "App-wide project" }),
            "workspace-b"
        );
        expect(getWorkRecords("projects", "workspace-a")).toEqual([project]);
        expect(getWorkCollectionStore("tasks", "workspace-a")).toBe(getWorkCollectionStore("tasks", "workspace-b"));
        expect(workCollectionPrefix("tasks", "workspace-a")).toBe(workCollectionPrefix("tasks", AppTaskScope));
        upsertWorkRecord("documents", { title: "Workspace-only document" }, "workspace-a");
        expect(getWorkRecords("documents", "workspace-b")).toEqual([]);
    });

    it("migrates workspace records, saved views and project references without losing colliding IDs", () => {
        for (const scope of ["workspace-a", "workspace-b"]) {
            localStorage.setItem(
                legacyKey(scope, "projects", "project"),
                JSON.stringify(record("project", `Project ${scope}`))
            );
            localStorage.setItem(
                legacyKey(scope, "tasks", "task"),
                JSON.stringify(record("task", `Task ${scope}`, { projectId: "project" }))
            );
            localStorage.setItem(
                legacyKey(scope, "saved-views", "view"),
                JSON.stringify({
                    ...record("view", "Saved"),
                    name: `View ${scope}`,
                    target: "tasks",
                    settings: { projectId: "project", layout: "Board" },
                })
            );
        }
        migrateWorkspaceTaskRecords(localStorage);
        for (const collection of ["tasks", "projects", "task-saved-views"]) getWorkCollectionStore(collection).reload();
        const tasks = getWorkRecords<TaskRecord>("tasks", "new-workspace");
        const projects = getWorkRecords<TaskRecord>("projects", "new-workspace");
        const views = getWorkRecords("task-saved-views", "new-workspace");
        expect(tasks).toHaveLength(2);
        expect(projects).toHaveLength(2);
        expect(views).toHaveLength(2);
        expect(new Set(tasks.map((task) => task.id)).size).toBe(2);
        for (const task of tasks) {
            expect(projects.find((project) => project.id === task.projectId).legacyScope).toBe(task.legacyScope);
            const view = views.find((view) => view.legacyScope === task.legacyScope);
            expect((view.settings as any).projectId).toBe(task.projectId);
        }
        expect(localStorage.getItem(legacyKey("workspace-a", "tasks", "task"))).not.toBeNull();
        migrateWorkspaceTaskRecords(localStorage);
        expect(getWorkRecords("tasks")).toHaveLength(2);
        removeWorkRecord("tasks", tasks[0].id);
        getWorkCollectionStore("tasks").reload();
        expect(getWorkRecords("tasks")).toHaveLength(1);
    });

    it("keeps original records when a migration write fails and retries idempotently", () => {
        const key = legacyKey("legacy", "tasks", "task");
        localStorage.setItem(key, JSON.stringify(record("task", "Recoverable")));
        const partialStorage = {
            getItem: (name: string) => localStorage.getItem(name),
            key: (index: number) => localStorage.key(index),
            get length() {
                return localStorage.length;
            },
            setItem: (name: string, value: string) => {
                if (name.startsWith("kronos:task-migration:")) throw new Error("Quota exceeded");
                localStorage.setItem(name, value);
            },
        };
        expect(() => migrateWorkspaceTaskRecords(partialStorage)).toThrow("Quota exceeded");
        expect(localStorage.getItem(key)).not.toBeNull();
        migrateWorkspaceTaskRecords(localStorage);
        getWorkCollectionStore("tasks").reload();
        expect(getWorkRecords("tasks")).toHaveLength(1);
    });
});
