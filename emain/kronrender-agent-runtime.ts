// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { randomUUID } from "node:crypto";
import { exportCanvasImage, placeCanvasImage, type CanvasBridge } from "./canvas-image-bridge";
import { editWithAgentProvider } from "./kronrender-agent-provider";

type RenderResult = Awaited<ReturnType<typeof editWithAgentProvider>>;
type RenderJob = {
    id: string;
    workspaceId: string;
    state: "running" | "complete" | "failed" | "cancelled";
    nodeIds: string[];
    createdAt: number;
    controller: AbortController;
    result?: RenderResult;
    error?: string;
};

export class KronRenderAgentRuntime {
    jobs = new Map<string, RenderJob>();
    starting = 0;
    constructor(public edit = editWithAgentProvider) {}

    async execute(
        operation: string,
        input: Record<string, any>,
        workspaceId: string,
        bridge: CanvasBridge,
        signal?: AbortSignal
    ) {
        if (!workspaceId) throw new Error("This render has no owning workspace.");
        signal?.throwIfAborted();
        if (operation === "edit_canvas") {
            if ([...this.jobs.values()].filter((job) => job.state === "running").length + this.starting >= 2)
                throw new Error("Two image edits are already running. Inspect their jobs before starting another.");
            this.starting++;
            let selection;
            try {
                selection = await exportCanvasImage(bridge, input.nodeIds, signal);
            } finally {
                this.starting--;
            }
            const job: RenderJob = {
                id: randomUUID(),
                workspaceId,
                state: "running",
                nodeIds: selection.nodeIds,
                createdAt: Date.now(),
                controller: new AbortController(),
            };
            this.jobs.set(job.id, job);
            for (const [id, prior] of this.jobs) {
                if (this.jobs.size <= 8) break;
                if (prior.state !== "running") this.jobs.delete(id);
            }
            void this.edit(
                { prompt: input.prompt, aspectRatio: input.aspectRatio ?? "3:2", dataUrl: selection.dataUrl },
                job.controller.signal
            )
                .then((result) => {
                    if (job.state === "running") {
                        job.result = result;
                        job.state = "complete";
                    }
                })
                .catch((error) => {
                    if (job.state === "running") {
                        job.state = "failed";
                        job.error = String(error.message ?? error).slice(0, 1000);
                    }
                });
            return { content: [{ type: "text" as const, text: JSON.stringify(this.describe(job)) }] };
        }
        const job = this.jobs.get(input.id);
        if (!job || job.workspaceId !== workspaceId)
            throw new Error("This image job does not belong to this workspace or expired after an app restart.");
        if (operation === "cancel") {
            if (job.state === "running") {
                job.state = "cancelled";
                job.controller.abort();
            }
            return { content: [{ type: "text" as const, text: JSON.stringify(this.describe(job)) }] };
        }
        if (operation === "job") {
            return {
                content: [
                    { type: "text" as const, text: JSON.stringify(this.describe(job)) },
                    ...(job.state === "complete"
                        ? [{ type: "image" as const, mimeType: "image/png", data: job.result.dataUrl.split(",")[1] }]
                        : []),
                ],
            };
        }
        if (operation !== "place_on_canvas") throw new Error("Unknown KronRender agent operation.");
        if (job.state !== "complete")
            throw new Error(
                `The image job is ${job.state}. ${job.error ?? "Wait for a completed result before placing it."}`
            );
        const result = await placeCanvasImage(bridge, job.result.dataUrl, input, signal);
        return {
            content: [
                {
                    type: "text" as const,
                    text: JSON.stringify({
                        ...result,
                        renderId: job.id,
                        provider: job.result.provider,
                        model: job.result.model,
                    }),
                },
            ],
        };
    }

    describe(job: RenderJob) {
        return {
            id: job.id,
            state: job.state,
            nodeIds: job.nodeIds,
            createdAt: job.createdAt,
            provider: "openai-codex",
            model: job.result?.model,
            error: job.error,
            reportedQuality: job.result?.reportedQuality,
            reportedSize: job.result?.reportedSize,
            next:
                job.state === "running"
                    ? "Poll this exact job; do not resubmit. This uses the KronOS agent account, not ComfyUI."
                    : undefined,
        };
    }

    dispose() {
        for (const job of this.jobs.values()) if (job.state === "running") job.controller.abort();
    }
}

export const kronRenderAgentRuntime = new KronRenderAgentRuntime();

process.once("exit", () => kronRenderAgentRuntime.dispose());
