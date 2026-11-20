import type { CronJob, CronJobCreatePayload, CronJobUpdates, SessionInfo } from "@hermes/types/hermes";

export type { CronJob, SessionInfo };
export type RoutineValues = { name: string; schedule: string; prompt: string; deliver: string };
export type RoutineBridge = {
    request: <T>(input: HermesApiIpcRequest) => Promise<T>;
};

export async function connectRoutines(): Promise<RoutineBridge> {
    const { getApi } = await import("@/store/global");
    const api = getApi();
    if (!api?.hermesApi) throw new Error("Routines require the KronOS desktop runtime.");
    return { request: (input) => api.hermesApi(input) };
}

export function routineTitle(job: CronJob): string {
    return job.name?.trim() || job.prompt?.trim().slice(0, 60) || job.script?.trim().slice(0, 60) || job.id;
}

export function routineState(job: CronJob): string {
    return job.state?.trim() || (job.enabled ? "scheduled" : "paused");
}

export function routineValues(job?: CronJob): RoutineValues {
    return {
        name: job?.name || "",
        schedule: job?.schedule?.expr || job?.schedule_display || "",
        prompt: job?.prompt || "",
        deliver: job?.deliver || "local",
    };
}

export function validateRoutine(values: RoutineValues, scriptOnly = false): RoutineValues {
    const name = values.name.trim();
    const schedule = values.schedule.trim();
    const prompt = values.prompt.trim();
    const deliver = values.deliver.trim() || "local";
    if (!schedule) throw new Error("Enter a schedule.");
    if (!scriptOnly && !prompt) throw new Error("Enter an agent instruction.");
    if (name.length > 300 || prompt.length > 100000 || schedule.length > 500 || deliver.length > 1000)
        throw new Error("This routine exceeds the supported field length.");
    return { name, schedule, prompt, deliver };
}

function route(profile: string, id?: string): HermesApiIpcRequest {
    return { profile, path: `/api/cron/jobs${id ? `/${encodeURIComponent(id)}` : ""}` };
}

export async function readRoutines(bridge: RoutineBridge, profile: string): Promise<CronJob[]> {
    const result = await bridge.request<CronJob[]>({
        ...route(profile),
        path: `/api/cron/jobs?profile=${encodeURIComponent(profile)}`,
        timeoutMs: 120000,
    });
    if (!Array.isArray(result)) throw new Error("The scheduler returned an invalid job list.");
    return result;
}

export async function saveRoutine(
    bridge: RoutineBridge,
    profile: string,
    values: RoutineValues,
    job?: CronJob
): Promise<CronJob> {
    const next = validateRoutine(values, Boolean(job?.no_agent && job?.script));
    if (!job)
        return bridge.request<CronJob>({
            ...route(profile),
            method: "POST",
            body: next satisfies CronJobCreatePayload,
        });
    const updates: CronJobUpdates = { name: next.name, schedule: next.schedule, deliver: next.deliver };
    if (!job.no_agent || next.prompt) updates.prompt = next.prompt;
    return bridge.request<CronJob>({ ...route(profile, job.id), method: "PUT", body: { updates } });
}

export async function routineCommand(
    bridge: RoutineBridge,
    profile: string,
    job: CronJob,
    action: "pause" | "resume" | "trigger" | "delete"
) {
    return bridge.request({
        ...route(profile, job.id),
        path: `${route(profile, job.id).path}${action === "delete" ? "" : `/${action}`}`,
        method: action === "delete" ? "DELETE" : "POST",
        ...(action === "trigger" ? { timeoutMs: 120000 } : {}),
    });
}

export async function readRoutineRuns(bridge: RoutineBridge, profile: string, id: string): Promise<SessionInfo[]> {
    const result = await bridge.request<{ runs: SessionInfo[] }>({
        ...route(profile, id),
        path: `${route(profile, id).path}/runs?limit=30`,
    });
    return result.runs ?? [];
}
