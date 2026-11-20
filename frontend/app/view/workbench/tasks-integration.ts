import { hermesSurfaceController } from "@/app/view/hermes/hermes-surface-controller";
import {
    agentActivityTimeline,
    subscribeAgentActivityStream,
    type LiveAgentSurfaceActivity,
} from "@/types/agent-activity";
import { normalizeTask, type TaskRecord, type TaskSource, type TaskStatus } from "./tasks-model";
import { getWorkRecords, upsertWorkRecord } from "./workbench-store";

export const TaskTodoSourceEvent = "kronos:task-source-todos";
export type TaskTodoSnapshot = {
    sessionId: string;
    profile?: string;
    timestamp?: number;
    todos: { id: string; content: string; status: "pending" | "in_progress" | "completed" | "cancelled" }[];
};
let consumers = 0;
let stop: (() => void) | undefined;

function sourceId(kind: string, id: string) {
    let first = 2166136261;
    let second = 5381;
    for (let index = 0; index < id.length; index++) {
        first = Math.imul(first ^ id.charCodeAt(index), 16777619);
        second = Math.imul(second, 33) ^ id.charCodeAt(index);
    }
    return `${kind}-${(first >>> 0).toString(16)}-${(second >>> 0).toString(16)}`;
}

function statusForPhase(phase: string): TaskStatus {
    if (["succeeded", "completed", "success"].includes(phase)) return "Completed";
    if (["cancelled", "canceled", "removed"].includes(phase)) return "Canceled";
    if (["running", "in_progress", "verifying"].includes(phase)) return "In Progress";
    if (["failed", "error", "blocked", "paused", "degraded", "awaiting-approval"].includes(phase)) return "In Review";
    return "Not Started";
}

function acceptSource(source: TaskSource) {
    const id = sourceId(source.kind, source.id);
    const existing = getWorkRecords<TaskRecord>("tasks").find((record) => record.id === id);
    if (existing && (existing.source?.kind !== source.kind || existing.source?.id !== source.id)) {
        throw new Error("A linked agent task has a conflicting identity. The existing task was kept.");
    }
    if (existing?.source?.seenAt > source.seenAt) return;
    const title = existing && existing.title !== existing.source?.label ? existing.title : source.label;
    const status = statusForPhase(source.phase);
    if (
        existing &&
        existing.title === title &&
        existing.status === status &&
        JSON.stringify(existing.source) === JSON.stringify(source)
    )
        return;
    upsertWorkRecord<TaskRecord>("tasks", {
        ...(existing ? {} : normalizeTask({ title, assignee: "KronOS Agent" })),
        id,
        title,
        status,
        source,
    });
}

export function syncTaskTodos(snapshot: TaskTodoSnapshot) {
    if (
        !snapshot ||
        typeof snapshot.sessionId !== "string" ||
        !snapshot.sessionId.trim() ||
        !Array.isArray(snapshot.todos)
    )
        return;
    const seenAt = Number.isFinite(snapshot.timestamp) ? snapshot.timestamp : Date.now();
    for (const todo of snapshot.todos.slice(0, 500)) {
        if (
            !todo ||
            typeof todo.id !== "string" ||
            !todo.id.trim() ||
            typeof todo.content !== "string" ||
            !todo.content.trim() ||
            !["pending", "in_progress", "completed", "cancelled"].includes(todo.status)
        )
            continue;
        acceptSource({
            kind: "agent-todo",
            id: JSON.stringify([snapshot.profile || "", snapshot.sessionId, todo.id]),
            label: todo.content.trim().slice(0, 2000),
            phase: todo.status,
            sessionId: snapshot.sessionId,
            ...(snapshot.profile ? { profile: snapshot.profile } : {}),
            seenAt,
        });
    }
}

export function syncTaskAgentActivity(activity: LiveAgentSurfaceActivity) {
    const work = activity?.swarm;
    // Tool completion is not completion of its enclosing task; only explicit worker goals are projected.
    if (!work?.runId || !work.nodeId || typeof work.goal !== "string" || !work.goal.trim()) return;
    const phase = work.removed ? "removed" : work.status;
    if (typeof phase !== "string") return;
    acceptSource({
        kind: "agent-work",
        id: JSON.stringify([activity.source, work.runId, work.nodeId]),
        label: work.goal.trim().slice(0, 2000),
        phase,
        sessionId: activity.source === "hermes" ? work.parentSessionId || undefined : undefined,
        runId: work.runId,
        blockId: activity.blockid,
        summary: typeof work.summary === "string" ? work.summary.slice(0, 20_000) : undefined,
        seenAt: Number.isFinite(activity.timestamp) ? activity.timestamp : Date.now(),
    });
}

export function openTaskSource(source: TaskSource) {
    if (!source?.sessionId) throw new Error("This source does not expose a conversation to open.");
    hermesSurfaceController.requestOpenChat(source.sessionId);
}

export function startAppTaskIntegration() {
    if (typeof window === "undefined") return () => {};
    consumers++;
    if (!stop) {
        const acceptActivity = (activity: LiveAgentSurfaceActivity) => {
            try {
                syncTaskAgentActivity(activity);
            } catch {
                /* The shared store exposes persistence failures to the task surface. */
            }
        };
        const acceptTodos = (event: CustomEvent<TaskTodoSnapshot>) => {
            try {
                syncTaskTodos(event.detail);
            } catch {
                /* The shared store exposes persistence failures to the task surface. */
            }
        };
        for (const activity of agentActivityTimeline.getAll()) acceptActivity(activity);
        const unsubscribe = subscribeAgentActivityStream(acceptActivity);
        window.addEventListener(TaskTodoSourceEvent, acceptTodos);
        stop = () => {
            unsubscribe();
            window.removeEventListener(TaskTodoSourceEvent, acceptTodos);
        };
    }
    let closed = false;
    return () => {
        if (closed) return;
        closed = true;
        consumers--;
        if (!consumers) {
            stop?.();
            stop = undefined;
        }
    };
}
