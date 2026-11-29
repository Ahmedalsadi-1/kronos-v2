// Copyright 2026, KronOS.
import type { SubagentProgress } from "@hermes/store/subagents";
import type { PenActivityRun } from "./os-pen-activity-preview";

type RunNode = {
    id: string;
    name: string;
    status: string;
    task: string;
    model?: string;
    started?: number;
    ended?: number;
    cost?: number;
    tokens?: number;
    children: RunNode[];
    kind?: "task";
    branchOffset?: number;
};

function status(value: string) {
    if (["completed", "succeeded", "done"].includes(value)) return "done";
    if (["failed", "error"].includes(value)) return "failed";
    if (["cancelled", "interrupted", "stopped"].includes(value)) return "stopped";
    if (["waiting", "awaiting-approval", "paused"].includes(value)) return "waiting";
    if (value === "queued") return "queued";
    return "running";
}

export function makeRunTree(run: PenActivityRun, workers: SubagentProgress[]): RunNode {
    const main = run?.rows.find((row) => row.id === "main");
    const nodes = new Map<string, RunNode>(
        workers.map((worker) => [
            worker.id,
            {
                id: worker.id,
                name: worker.id,
                status: status(worker.status),
                task: worker.goal,
                model: worker.model,
                started: worker.startedAt,
                ended: ["completed", "failed", "interrupted"].includes(worker.status) ? worker.updatedAt : undefined,
                cost: worker.costUsd,
                tokens:
                    worker.inputTokens != null || worker.outputTokens != null
                        ? (worker.inputTokens ?? 0) + (worker.outputTokens ?? 0)
                        : undefined,
                children: [],
            },
        ])
    );
    for (const row of run?.rows ?? []) {
        if (row.id === "main" || nodes.has(row.id)) continue;
        nodes.set(row.id, {
            id: row.id,
            name: row.id,
            task: row.goal,
            status: status(row.status),
            started: row.since,
            children: [],
        });
    }
    const children: RunNode[] = [];
    for (const node of nodes.values()) {
        const worker = workers.find((item) => item.id === node.id);
        const seen = new Set([node.id]);
        let parent = worker?.parentId;
        let cycle = false;
        while (parent && nodes.has(parent)) {
            if (seen.has(parent)) {
                cycle = true;
                break;
            }
            seen.add(parent);
            parent = workers.find((item) => item.id === parent)?.parentId;
        }
        const owner = !cycle && worker?.parentId ? nodes.get(worker.parentId) : undefined;
        if (owner) owner.children.push(node);
        else children.push(node);
    }
    function appendTasks(owner: RunNode[], tasks: RunNode[]) {
        let branch = owner;
        tasks.forEach((task, index) => {
            task.branchOffset = [-56, 56, 0][index % 3];
            branch.push(task);
            branch = task.children;
        });
    }
    appendTasks(children, (run?.checkpoints ?? []).map(checkpoint => ({
        id: `task:${checkpoint.id}`,
        name: checkpoint.title,
        task: run.agent?.name || "KronOS Agent",
        status: checkpoint.status,
        started: run.since + checkpoint.at,
        children: [],
        kind: "task",
    })));
    for (const worker of workers) {
        const owner = nodes.get(worker.id);
        if (!owner) continue;
        const tools = worker.stream.filter(entry => entry.kind === "tool");
        appendTasks(owner.children, tools.map((entry, index) => ({
            id: `task:${worker.id}:${entry.at}:${index}`,
            name: entry.text,
            task: worker.id,
            status: entry.isError ? "failed" : index === tools.length - 1 && worker.status === "running" ? "running" : "done",
            started: entry.at,
            children: [],
            kind: "task",
        })));
    }
    const last = run?.checkpoints?.at(-1);
    return {
        id: run?.sessionId || "kronos-agent",
        name: run?.agent?.name || "KronOS Agent",
        task: run?.agent?.goal || main?.goal || main?.detail || "Current conversation",
        status: status(
            run?.agent?.status ||
                main?.status ||
                last?.status ||
                (children.some((child) => child.status === "running") ? "running" : "queued")
        ),
        started: run?.since,
        children,
    };
}

type RunLoopStep = {
    id: string;
    label: string;
    summary: string;
    status: string;
    agent: { id: string; name: string };
    time?: number;
    tokens?: number;
    model?: string;
};

export function makeRunLoopSteps(run: PenActivityRun, workers: SubagentProgress[] = []): RunLoopStep[] {
    const steps: RunLoopStep[] = (run?.checkpoints ?? []).map((checkpoint, index, entries) => ({
        id: checkpoint.id,
        label: checkpoint.title,
        summary: checkpoint.title,
        status: checkpoint.status,
        agent: { id: run.sessionId || "kronos-agent", name: run.agent?.name || "KronOS Agent" },
        time: Math.max(0, checkpoint.at - (entries[index - 1]?.at ?? 0)),
    }));
    for (const worker of workers) {
        const phase = status(worker.status);
        steps.push({
            id: `worker:${worker.id}`,
            label: worker.id,
            summary: worker.summary || worker.goal,
            status: phase,
            agent: { id: worker.id, name: worker.id },
            model: worker.model,
            time: worker.durationSeconds != null ? Math.max(0, worker.durationSeconds * 1000) : undefined,
            tokens: worker.inputTokens != null || worker.outputTokens != null ? (worker.inputTokens ?? 0) + (worker.outputTokens ?? 0) : undefined,
        });
    }
    return steps;
}
