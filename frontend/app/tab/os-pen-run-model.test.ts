import type { SubagentProgress } from "@hermes/store/subagents";
import { describe, expect, it } from "vitest";
import type { PenActivityRun } from "./os-pen-activity-preview";
import { makeRunLoopSteps, makeRunTree } from "./os-pen-run-model";

const run: PenActivityRun = {
    since: 1000,
    sessionId: "session",
    agent: { name: "KronOS Agent", goal: "Update the workspace", status: "running" },
    rows: [],
    checkpoints: [{ id: "tool-1", title: "Read workspace files", status: "done", at: 120 }],
};
const worker = (id: string, parentId: string = null): SubagentProgress => ({
    id,
    parentId,
    goal: `${id} task`,
    status: "running",
    startedAt: 1000,
    updatedAt: 2000,
    taskCount: 1,
    taskIndex: 0,
    filesRead: [],
    filesWritten: [],
    stream: [],
    model: "secondary model",
});

describe("real run presentation data", () => {
    it("keeps agent identity separate from model and preserves delegation", () => {
        const tree = makeRunTree(run, [worker("Research bot"), worker("File bot", "Research bot")]);
        expect(tree.name).toBe("KronOS Agent");
        expect(tree.task).toBe("Update the workspace");
        expect(tree.children[0].name).toBe("Research bot");
        expect(tree.children[0].model).toBe("secondary model");
        expect(tree.children[0].children[0].name).toBe("File bot");
    });
    it("contains malformed parent cycles without losing agents", () => {
        const tree = makeRunTree(run, [worker("a", "b"), worker("b", "a")]);
        expect(tree.children.filter(node => node.kind !== "task").map((node) => node.id)).toEqual(["a", "b"]);
    });
    it("uses recorded steps without inventing a pipeline", () => {
        expect(makeRunLoopSteps(run).map((step) => step.label)).toEqual(["Read workspace files"]);
        expect(makeRunLoopSteps(undefined)).toEqual([]);
    });
    it("uses the main agent state even without preview widgets", () => {
        const tree = makeRunTree({ ...run, agent: { ...run.agent, status: "failed" } }, []);
        expect(tree.status).toBe("failed");
        expect(tree.children[0].kind).toBe("task");
        expect(tree.cost).toBeUndefined();
    });
});

it("includes dispatched workers in the original loop card data from queued through completion", () => {
    const queued = { ...worker("Research bot"), status: "queued" as const };
    expect(makeRunLoopSteps(run, [queued]).at(-1)).toMatchObject({ id: "worker:Research bot", label: "Research bot", status: "queued", agent: { id: "Research bot", name: "Research bot" } });
    expect(makeRunLoopSteps(run, [{ ...queued, status: "running" }]).at(-1).status).toBe("running");
    expect(makeRunLoopSteps(run, [{ ...queued, status: "completed" }]).at(-1).status).toBe("done");
});

it("branches task cards downward with alternating horizontal positions", () => {
    const tree = makeRunTree(run, []);
    expect(tree.children[0].kind).toBe("task");
    expect(makeRunLoopSteps(run)).toHaveLength(run.checkpoints.length);
});

it("preserves the original agent delegation tree when workers use tools", () => {
    const agent = worker("Research bot");
    agent.stream = [{ kind: "tool", at: 1100, text: "Search files" }, { kind: "tool", at: 1200, text: "Read files" }];
    const tree = makeRunTree(run, [agent, worker("File bot", agent.id)]);
    expect(tree.children.filter(node => node.kind !== "task").map(node => node.id)).toEqual([agent.id]);
    expect(tree.children[0].children.map(node => node.name)).toEqual(["File bot", "Search files"]);
    expect(tree.children[0].children[1].children[0]).toMatchObject({ name: "Read files", branchOffset: 56 });
    expect(tree.children[0].children[1].branchOffset).toBe(-56);
});
