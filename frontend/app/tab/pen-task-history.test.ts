// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import { syncPenSubagentTasks } from "./pen-task-history";

const ExistingTabs = new Set(["personal"]);
const Worker = { id: "worker", goal: "Inspect scene", status: "running", since: 1, blockId: "blend" };

describe("subagent task groups", () => {
    it("never groups the main agent or queued subagents", () => {
        expect(
            syncPenSubagentTasks(
                [],
                "request",
                [
                    { ...Worker, id: "main" },
                    { ...Worker, status: "queued" },
                ],
                ExistingTabs
            )
        ).toEqual([]);
    });

    it.each(["completed", "failed", "interrupted"])("removes a %s subagent group", (status) => {
        const groups = syncPenSubagentTasks([], "request", [Worker], ExistingTabs);
        expect(groups).toEqual([
            expect.objectContaining({ id: "request:worker", title: "Inspect scene", tabIds: ["blend"] }),
        ]);
        expect(syncPenSubagentTasks(groups, "request", [{ ...Worker, status }], ExistingTabs)).toEqual([]);
    });

    it("keeps other requests and workers while removing finished groups", () => {
        let groups = syncPenSubagentTasks([], "other", [Worker], ExistingTabs);
        groups = syncPenSubagentTasks(groups, "request", [Worker, { ...Worker, id: "second" }], ExistingTabs);
        groups = syncPenSubagentTasks(groups, "request", [{ ...Worker, id: "second" }], ExistingTabs);
        expect(groups.map(({ id }) => id)).toEqual(["other:worker", "request:second"]);
        expect(syncPenSubagentTasks(groups, "request", [], ExistingTabs).map(({ id }) => id)).toEqual(["other:worker"]);
    });

    it("leaves pre-existing tabs ungrouped and retains new tabs as a worker changes surfaces", () => {
        let groups = syncPenSubagentTasks([], "request", [{ ...Worker, blockId: "personal" }], ExistingTabs);
        expect(groups[0].tabIds).toEqual([]);
        groups = syncPenSubagentTasks(groups, "request", [Worker], ExistingTabs);
        groups = syncPenSubagentTasks(groups, "request", [{ ...Worker, blockId: "files" }], ExistingTabs);
        expect(groups[0].tabIds).toEqual(["blend", "files"]);
    });
});
