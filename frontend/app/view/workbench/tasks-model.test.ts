import { describe, expect, it } from "vitest";
import {
    DefaultTaskView,
    filterTasks,
    groupTasks,
    normalizeTask,
    restoreTaskView,
    taskDropPatch,
    type TaskRecord,
} from "./tasks-model";

const task = (id: string, patch: Partial<TaskRecord> = {}): TaskRecord => ({
    id,
    createdAt: "2026-11-20T10:00:00Z",
    updatedAt: "2026-11-20T10:00:00Z",
    ...normalizeTask({ title: id }),
    ...patch,
});

describe("task and saved view records", () => {
    it("round-trips filters, sorting and layout without changing record identity", () => {
        const saved = {
            ...DefaultTaskView,
            layout: "Board",
            group: "Project",
            status: "In Review",
            priority: "High",
            query: "proposal",
            assignee: "Hermes",
            projectId: "customer",
            sort: "due",
        };
        const restored = restoreTaskView(JSON.parse(JSON.stringify(saved)));
        expect(restored).toEqual(saved);
        const matching = task("one", {
            title: "Customer proposal",
            status: "In Review",
            priority: "High",
            assignee: "Hermes",
            projectId: "customer",
            dueDate: "2026-11-22",
        });
        expect(
            filterTasks([matching, task("two", { title: "Customer proposal", status: "Completed" })], restored)
        ).toEqual([matching]);
    });

    it("falls back from corrupt or unsupported saved settings", () => {
        expect(
            restoreTaskView({
                layout: "Grid",
                group: "Owner",
                sort: "newest",
                status: "Ready",
                priority: null,
                query: ["x"],
                assignee: 12,
            })
        ).toEqual(DefaultTaskView);
        expect(restoreTaskView(null)).toEqual(DefaultTaskView);
    });

    it("uses empty status lanes as board drop targets and moves only the chosen property", () => {
        const records = [task("one", { status: "Not Started", projectId: "same-project" })];
        const view = { ...DefaultTaskView, layout: "Board" as const };
        expect(groupTasks(records, view, []).find((item) => item.key === "In Progress").items).toEqual([]);
        const moved = { ...records[0], ...taskDropPatch("Status", "In Progress") };
        expect(moved.id).toBe("one");
        expect(moved.projectId).toBe("same-project");
        expect(moved.status).toBe("In Progress");
        expect(taskDropPatch("Status", "unexpected")).toEqual({});
        expect(taskDropPatch("Project", "unassigned")).toEqual({ projectId: "" });
    });

    it("sorts overdue and scheduled dates before undated records without mutating input", () => {
        const records = [
            task("undated"),
            task("later", { dueDate: "2026-12-01" }),
            task("earlier", { dueDate: "2026-11-21" }),
        ];
        expect(filterTasks(records, { ...DefaultTaskView, sort: "due" }).map((item) => item.id)).toEqual([
            "earlier",
            "later",
            "undated",
        ]);
        expect(records.map((item) => item.id)).toEqual(["undated", "later", "earlier"]);
    });

    it("rejects blank titles and impossible dates before writes", () => {
        expect(() => normalizeTask({ title: "  " })).toThrow("Enter a title");
        expect(() => normalizeTask({ title: "Task", dueDate: "2026-02-30" })).toThrow("valid due date");
        expect(() => normalizeTask({ title: "Task", dueDate: "2026-99-99" })).toThrow("valid due date");
        expect(normalizeTask({ title: " Task ", dueDate: "2028-02-29" }).title).toBe("Task");
    });
});
