import { describe, expect, it, vi } from "vitest";
import {
    readRoutineRuns,
    readRoutines,
    routineCommand,
    saveRoutine,
    type CronJob,
    type RoutineBridge,
} from "./routines-model";

const Job: CronJob = {
    id: "job/a",
    name: "Daily report",
    enabled: true,
    prompt: "Read the project",
    schedule: { expr: "0 9 * * *" },
};
const Values = { name: " Changed ", prompt: " Summarize changes ", schedule: " 0 8 * * 1-5 ", deliver: "local" };

describe("existing Hermes scheduler adapter", () => {
    it("keeps profile and escaped job identity on list, history and mutations", async () => {
        const request = vi.fn().mockResolvedValue([]);
        const bridge = { request } as RoutineBridge;
        await readRoutines(bridge, "research team");
        expect(request).toHaveBeenLastCalledWith({
            profile: "research team",
            path: "/api/cron/jobs?profile=research%20team",
            timeoutMs: 120000,
        });
        request.mockResolvedValue({ runs: [{ id: "run-1", title: "Real run" }] });
        expect(await readRoutineRuns(bridge, "research team", Job.id)).toEqual([{ id: "run-1", title: "Real run" }]);
        expect(request).toHaveBeenLastCalledWith({
            profile: "research team",
            path: "/api/cron/jobs/job%2Fa/runs?limit=30",
        });
        await routineCommand(bridge, "research team", Job, "pause");
        expect(request).toHaveBeenLastCalledWith({
            profile: "research team",
            path: "/api/cron/jobs/job%2Fa/pause",
            method: "POST",
        });
        await routineCommand(bridge, "research team", Job, "delete");
        expect(request).toHaveBeenLastCalledWith({
            profile: "research team",
            path: "/api/cron/jobs/job%2Fa",
            method: "DELETE",
        });
    });

    it("uses existing create/update payloads and preserves script-only jobs", async () => {
        const request = vi.fn().mockResolvedValue(Job);
        const bridge = { request } as RoutineBridge;
        await saveRoutine(bridge, "default", Values);
        expect(request).toHaveBeenLastCalledWith({
            profile: "default",
            path: "/api/cron/jobs",
            method: "POST",
            body: { name: "Changed", prompt: "Summarize changes", schedule: "0 8 * * 1-5", deliver: "local" },
        });
        await saveRoutine(
            bridge,
            "default",
            { ...Values, prompt: "" },
            { ...Job, no_agent: true, script: "existing.sh" }
        );
        expect(request).toHaveBeenLastCalledWith({
            profile: "default",
            path: "/api/cron/jobs/job%2Fa",
            method: "PUT",
            body: { updates: { name: "Changed", schedule: "0 8 * * 1-5", deliver: "local" } },
        });
        await expect(saveRoutine(bridge, "default", { ...Values, prompt: "" })).rejects.toThrow("agent instruction");
        expect(request).toHaveBeenCalledTimes(2);
    });

    it("propagates backend errors and rejects malformed lists without inventing jobs", async () => {
        const request = vi.fn().mockResolvedValue({ jobs: [] });
        await expect(readRoutines({ request } as RoutineBridge, "default")).rejects.toThrow("invalid job list");
        request.mockRejectedValue(new Error("Scheduler offline"));
        await expect(routineCommand({ request } as RoutineBridge, "default", Job, "trigger")).rejects.toThrow(
            "Scheduler offline"
        );
        expect(request).toHaveBeenLastCalledWith({
            profile: "default",
            path: "/api/cron/jobs/job%2Fa/trigger",
            method: "POST",
            timeoutMs: 120000,
        });
    });
});
