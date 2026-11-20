// @vitest-environment jsdom
import { hermesSurfaceController } from "@/app/view/hermes/hermes-surface-controller";
import { agentActivityTimeline, publishAgentActivity, type LiveAgentSurfaceActivity } from "@/types/agent-activity";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    openTaskSource,
    startAppTaskIntegration,
    syncTaskAgentActivity,
    syncTaskTodos,
    TaskTodoSourceEvent,
} from "./tasks-integration";
import type { TaskRecord } from "./tasks-model";
import { getWorkCollectionStore, getWorkRecords } from "./workbench-store";

beforeEach(() => {
    localStorage.clear();
    window.dispatchEvent(new StorageEvent("storage", { key: null, storageArea: localStorage }));
    agentActivityTimeline.clear();
    hermesSurfaceController.resetForTests();
});

describe("canonical agent task sources", () => {
    it("updates one durable todo task across workspaces, retaining its exact source conversation", () => {
        syncTaskTodos({
            sessionId: "session-a",
            timestamp: 100,
            todos: [{ id: "step-one", content: "Review the implementation", status: "in_progress" }],
        });
        const first = getWorkRecords<TaskRecord>("tasks", "workspace-a")[0];
        expect(first).toMatchObject({
            title: "Review the implementation",
            status: "In Progress",
            source: { kind: "agent-todo", sessionId: "session-a" },
        });
        syncTaskTodos({
            sessionId: "session-a",
            timestamp: 200,
            todos: [{ id: "step-one", content: "Review the implementation", status: "completed" }],
        });
        const records = getWorkRecords<TaskRecord>("tasks", "workspace-b");
        expect(records).toHaveLength(1);
        expect(records[0]).toMatchObject({ id: first.id, status: "Completed" });
        syncTaskTodos({
            sessionId: "session-a",
            timestamp: 150,
            todos: [{ id: "step-one", content: "Old event", status: "pending" }],
        });
        expect(getWorkRecords<TaskRecord>("tasks")[0].status).toBe("Completed");
        openTaskSource(records[0].source);
        expect(hermesSurfaceController.getSnapshot()).toMatchObject({ presentation: "hud", sessionId: "session-a" });
    });

    it("projects explicit worker goals and never treats an individual tool's success as task completion", () => {
        const base: LiveAgentSurfaceActivity = {
            source: "hermes",
            phase: "succeeded",
            action: "inspect",
            surface: "file",
            timestamp: 100,
            runid: "run",
            sessionid: "session",
        };
        syncTaskAgentActivity(base);
        expect(getWorkRecords("tasks")).toHaveLength(0);
        syncTaskAgentActivity({
            ...base,
            swarm: {
                runId: "run",
                nodeId: "worker",
                goal: "Verify persistence",
                status: "running",
                parentSessionId: "parent",
                childSessionId: "child",
            },
        });
        expect(getWorkRecords<TaskRecord>("tasks")[0]).toMatchObject({
            title: "Verify persistence",
            status: "In Progress",
            source: { sessionId: "parent" },
        });
        syncTaskAgentActivity({
            ...base,
            timestamp: 200,
            swarm: {
                runId: "run",
                nodeId: "worker",
                goal: "Verify persistence",
                status: "failed",
                parentSessionId: "parent",
                childSessionId: "child",
                summary: "One verification failed",
            },
        });
        expect(getWorkRecords<TaskRecord>("tasks")[0]).toMatchObject({
            status: "In Review",
            source: { phase: "failed", summary: "One verification failed" },
        });
    });

    it("shares one listener across mounted consumers and disconnects after the final consumer closes", () => {
        const store = getWorkCollectionStore<TaskRecord>("tasks");
        const write = vi.spyOn(store, "upsert");
        const first = startAppTaskIntegration();
        const second = startAppTaskIntegration();
        try {
            window.dispatchEvent(
                new CustomEvent(TaskTodoSourceEvent, {
                    detail: {
                        sessionId: "session",
                        timestamp: 100,
                        todos: [{ id: "task", content: "Do real work", status: "pending" }],
                    },
                })
            );
            expect(write).toHaveBeenCalledTimes(1);
            first();
            window.dispatchEvent(
                new CustomEvent(TaskTodoSourceEvent, {
                    detail: {
                        sessionId: "session",
                        timestamp: 200,
                        todos: [{ id: "task", content: "Do real work", status: "completed" }],
                    },
                })
            );
            expect(getWorkRecords<TaskRecord>("tasks")[0].status).toBe("Completed");
            second();
            publishAgentActivity({
                source: "hermes",
                phase: "running",
                surface: "panel",
                action: "thinking",
                swarm: {
                    runId: "run",
                    nodeId: "unwatched",
                    goal: "Not subscribed",
                    status: "running",
                    parentSessionId: "parent",
                },
            });
            expect(getWorkRecords("tasks")).toHaveLength(1);
        } finally {
            first();
            second();
            write.mockRestore();
        }
    });
});
