// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export type PenTaskAction = {
    id: string;
    title: string;
    timestamp: number;
    status: "running" | "completed" | "failed";
    blockId?: string;
    result?: string;
    image?: string;
};
export type PenTaskGroup = {
    id: string;
    title: string;
    status: "running" | "completed" | "failed";
    tabIds: string[];
    actions: PenTaskAction[];
};

export function updatePenTask(
    groups: PenTaskGroup[],
    task: Omit<PenTaskGroup, "actions" | "tabIds">,
    ownedIds: string[],
    action?: PenTaskAction
): PenTaskGroup[] {
    const prior = groups.find(({ id }) => id === task.id);
    const actions = prior?.actions ?? [];
    const next: PenTaskGroup = {
        ...task,
        tabIds: [...new Set([...(prior?.tabIds ?? []), ...ownedIds])],
        actions: action
            ? [
                  ...actions.filter(({ id }) => id !== action.id),
                  { ...actions.find(({ id }) => id === action.id), ...action },
              ]
                  .sort((a, b) => a.timestamp - b.timestamp)
                  .slice(-24)
            : actions,
    };
    return prior ? groups.map((group) => (group.id === task.id ? next : group)) : [...groups, next];
}

export function syncPenSubagentTasks(
    groups: PenTaskGroup[],
    requestId: string,
    workers: {
        id: string;
        goal: string;
        status: string;
        blockId?: string;
        tool?: string;
        detail?: string;
        imageUrl?: string;
        since: number;
    }[],
    existingTabs: ReadonlySet<string>
): PenTaskGroup[] {
    const prefix = `${requestId}:`;
    const active = workers.filter(({ id, status }) => id !== "main" && status === "running");
    const activeIds = new Set(active.map(({ id }) => prefix + id));
    let next = groups.filter(({ id }) => !id.startsWith(prefix) || activeIds.has(id));
    for (const worker of active) {
        const id = prefix + worker.id;
        const ownedIds = worker.blockId && !existingTabs.has(worker.blockId) ? [worker.blockId] : [];
        next = updatePenTask(next, { id, title: worker.goal, status: "running" }, ownedIds, {
            id: `${id}:activity`,
            title: worker.tool || worker.goal,
            timestamp: worker.since,
            status: "running",
            blockId: worker.blockId,
            result: worker.detail,
            image: worker.imageUrl,
        });
    }
    return next;
}
