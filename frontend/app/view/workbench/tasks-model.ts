import type { WorkRecord } from "./workbench-types";

export const TaskStatuses = ["Not Started", "In Progress", "In Review", "Completed", "Canceled"] as const;
export const TaskPriorities = ["Urgent", "High", "Medium", "Low", "None"] as const;
export type TaskStatus = (typeof TaskStatuses)[number];
export type TaskPriority = (typeof TaskPriorities)[number];
export type TaskFields = {
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    assignee: string;
    projectId: string;
    dueDate: string;
};
export type TaskSource = {
    kind: "agent-todo" | "agent-work";
    id: string;
    label: string;
    phase: string;
    sessionId?: string;
    runId?: string;
    blockId?: string;
    profile?: string;
    summary?: string;
    seenAt: number;
};
export type TaskRecord = WorkRecord & TaskFields & { source?: TaskSource };
export type ProjectRecord = TaskRecord;
export type TaskView = {
    layout: "List" | "Board";
    group: "Status" | "Priority" | "Project" | "Assignee" | "None";
    sort: "updated" | "title" | "due" | "priority";
    query: string;
    status: string;
    priority: string;
    projectId: string;
    assignee: string;
};
export type SavedTaskView = WorkRecord & { name: string; target: string; settings: TaskView; preferences?: boolean };
export const DefaultTaskView: TaskView = {
    layout: "List",
    group: "Status",
    sort: "updated",
    query: "",
    status: "",
    priority: "",
    projectId: "",
    assignee: "",
};

export function restoreTaskView(value: unknown): TaskView {
    if (!value || typeof value !== "object" || Array.isArray(value)) return { ...DefaultTaskView };
    const input = value as Record<string, unknown>;
    return {
        layout: input.layout === "Board" ? "Board" : "List",
        group: ["Status", "Priority", "Project", "Assignee", "None"].includes(String(input.group))
            ? (input.group as TaskView["group"])
            : "Status",
        sort: ["updated", "title", "due", "priority"].includes(String(input.sort))
            ? (input.sort as TaskView["sort"])
            : "updated",
        query: typeof input.query === "string" ? input.query : "",
        status: TaskStatuses.includes(input.status as TaskStatus) ? String(input.status) : "",
        priority: TaskPriorities.includes(input.priority as TaskPriority) ? String(input.priority) : "",
        projectId: typeof input.projectId === "string" ? input.projectId : "",
        assignee: typeof input.assignee === "string" ? input.assignee : "",
    };
}

export function normalizeTask(input: Partial<TaskRecord>): TaskFields {
    const title = typeof input.title === "string" ? input.title.trim() : "";
    if (!title) throw new Error("Enter a title.");
    const dueDate = typeof input.dueDate === "string" ? input.dueDate : "";
    const parsedDate = new Date(`${dueDate}T12:00:00Z`);
    if (
        dueDate &&
        (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
            !Number.isFinite(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== dueDate)
    ) {
        throw new Error("Enter a valid due date.");
    }
    return {
        title,
        description: typeof input.description === "string" ? input.description : "",
        status: TaskStatuses.includes(input.status) ? input.status : "Not Started",
        priority: TaskPriorities.includes(input.priority) ? input.priority : "None",
        assignee: typeof input.assignee === "string" ? input.assignee.trim() : "",
        projectId: typeof input.projectId === "string" ? input.projectId : "",
        dueDate,
    };
}

export function filterTasks(records: TaskRecord[], view: TaskView): TaskRecord[] {
    const query = view.query.trim().toLocaleLowerCase();
    const assignee = view.assignee.trim().toLocaleLowerCase();
    return records
        .filter((item) => {
            if (query && !`${item.title}\n${item.description}`.toLocaleLowerCase().includes(query)) return false;
            if (view.status && item.status !== view.status) return false;
            if (view.priority && item.priority !== view.priority) return false;
            if (view.projectId && (item.projectId || "unassigned") !== view.projectId) return false;
            if (assignee && !(item.assignee || "").toLocaleLowerCase().includes(assignee)) return false;
            return true;
        })
        .sort((a, b) => {
            let order = 0;
            if (view.sort === "title") order = a.title.localeCompare(b.title);
            if (view.sort === "updated") order = b.updatedAt.localeCompare(a.updatedAt);
            if (view.sort === "due") order = (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31");
            if (view.sort === "priority")
                order = TaskPriorities.indexOf(a.priority) - TaskPriorities.indexOf(b.priority);
            return order || a.id.localeCompare(b.id);
        });
}

export function groupTasks(records: TaskRecord[], view: TaskView, projects: ProjectRecord[]) {
    const groupKey = (item: TaskRecord) => {
        if (view.group === "Status") return item.status || "Not Started";
        if (view.group === "Priority") return item.priority || "None";
        if (view.group === "Project") return item.projectId || "unassigned";
        if (view.group === "Assignee") return item.assignee || "unassigned";
        return "all";
    };
    const keys: string[] =
        view.group === "Status"
            ? [...TaskStatuses]
            : view.group === "Priority"
              ? [...TaskPriorities]
              : [...new Set(records.map(groupKey))];
    return keys
        .map((key) => ({
            key,
            title:
                view.group === "Project"
                    ? projects.find((item) => item.id === key)?.title || "No project"
                    : key === "unassigned"
                      ? "Unassigned"
                      : key === "all"
                        ? "All"
                        : key,
            items: records.filter((item) => groupKey(item) === key),
        }))
        .filter((group) => view.layout === "Board" || group.items.length);
}

export function taskDropPatch(group: TaskView["group"], key: string): Partial<TaskRecord> {
    if (group === "Status" && TaskStatuses.includes(key as TaskStatus)) return { status: key as TaskStatus };
    if (group === "Priority" && TaskPriorities.includes(key as TaskPriority)) return { priority: key as TaskPriority };
    if (group === "Project") return { projectId: key === "unassigned" ? "" : key };
    if (group === "Assignee") return { assignee: key === "unassigned" ? "" : key };
    return {};
}
