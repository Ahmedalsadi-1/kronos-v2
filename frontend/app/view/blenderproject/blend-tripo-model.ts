// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { globalStore } from "@/app/store/jotaiStore";
import { getApi } from "@/store/global";
import { atom, type PrimitiveAtom } from "jotai";
import { BlenderSceneModel } from "./blender-scene-model";

type Generation = {
    phase: string;
    progress: number;
    taskId?: string;
    path?: string;
    sessionId?: string;
    sceneName?: string;
    error?: string;
    objects?: string[];
};
const Running = new Set(["submitting", "queued", "running", "pending", "downloading", "importing"]);
export class BlendTripoModel {
    private static instance: BlendTripoModel;
    static getInstance() {
        return (this.instance ??= new BlendTripoModel());
    }
    prompt = atom("");
    state = atom({ phase: "idle", progress: 0 }) as PrimitiveAtom<Generation>;
    configured = atom(false);
    private request: { id: string; prompt: string; path: string };
    private timer: ReturnType<typeof setTimeout>;
    private restoring = false;
    private constructor() {}
    private set(patch: Partial<Generation>) {
        globalStore.set(this.state, (current) => ({ ...current, ...patch }));
    }
    private call(operation: string, payload: Record<string, unknown> = {}) {
        return getApi().scene3dWorkspace({ operation, payload });
    }
    async connectStatus() {
        const status = await getApi().tripoSettings({ operation: "status" });
        globalStore.set(this.configured, status.configured);
    }
    async restore() {
        await this.connectStatus();
        if (this.restoring || globalStore.get(this.state).taskId || Running.has(globalStore.get(this.state).phase))
            return;
        this.restoring = true;
        try {
            const project = (await this.call("blend_project")) as Generation & {
                jobs: { taskId?: string; status: string }[];
            };
            const job = project.jobs
                .filter(
                    (job) =>
                        job.taskId &&
                        !["attached", "imported", "failed", "cancelled", "banned", "expired"].includes(job.status)
                )
                .at(-1);
            if (job) {
                this.set({
                    path: project.path,
                    sessionId: project.sessionId,
                    sceneName: project.sceneName,
                    taskId: job.taskId,
                    phase: job.status === "downloaded" ? "downloaded" : "running",
                    progress: 0,
                    error: "",
                });
                void this.poll();
            }
        } finally {
            this.restoring = false;
        }
    }
    async generate() {
        if (Running.has(globalStore.get(this.state).phase)) return;
        const prompt = globalStore.get(this.prompt).trim();
        if (!prompt || prompt.length > 1024) throw new Error("Describe your model in 1–1024 characters.");
        this.set({ phase: "submitting", progress: 0, error: "", objects: undefined, taskId: undefined });
        try {
            const project = (await this.call("blend_project")) as Generation;
            this.set({ path: project.path, sessionId: project.sessionId, sceneName: project.sceneName });
            if (!this.request || this.request.prompt !== prompt || this.request.path !== project.path)
                this.request = { id: crypto.randomUUID(), prompt, path: project.path };
            const task = (await this.call("tripo_generate", {
                path: project.path,
                prompt,
                faceLimit: 20000,
                requestId: this.request.id,
            })) as Generation & { status: string };
            this.request = null;
            this.set({
                taskId: task.taskId,
                phase: task.status === "success" ? "running" : task.status,
                progress: task.progress,
            });
            void this.poll();
        } catch (error) {
            this.set({ phase: "submission uncertain", error: error.message });
        }
    }
    resume() {
        clearTimeout(this.timer);
        this.set({ phase: "running", error: "" });
        void this.poll();
    }
    private async poll() {
        clearTimeout(this.timer);
        const current = globalStore.get(this.state);
        if (!current.taskId) return;
        try {
            const task =
                current.phase === "downloaded"
                    ? { status: "success", progress: 100 }
                    : ((await this.call("tripo_task", { path: current.path, taskId: current.taskId })) as {
                          status: string;
                          progress: number;
                      });
            if (["failed", "cancelled", "banned", "expired"].includes(task.status)) {
                this.set({ phase: task.status, progress: task.progress });
                return;
            }
            if (task.status !== "success") {
                this.set({ phase: task.status, progress: task.progress });
                this.timer = setTimeout(() => void this.poll(), 3000);
                return;
            }
            this.set({ phase: "downloading", progress: 100 });
            await this.call("tripo_import", { path: current.path, taskId: current.taskId });
            this.set({ phase: "importing" });
            const result = (await this.call("tripo_blend_import", {
                path: current.path,
                taskId: current.taskId,
                sessionId: current.sessionId,
                sceneName: current.sceneName,
            })) as { objects: string[] };
            this.set({ phase: "ready", progress: 100, objects: result.objects });
            const scene = BlenderSceneModel.getInstance();
            await scene.refresh();
            globalStore.set(scene.fitView, (value) => value + 1);
        } catch (error) {
            this.set({ phase: "paused", error: error.message });
        }
    }
}
export function isBlendTripoBusy(phase: string) {
    return Running.has(phase);
}
