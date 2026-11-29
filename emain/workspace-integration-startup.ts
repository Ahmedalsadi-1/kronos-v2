// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { ClientService, ObjectService } from "@/app/store/services";
import type { WebContents } from "electron";
import { requestBlenderWorkspace } from "./blender-workspace";
import { ensureKronRender } from "./comfyui-runtime";
import { HermesRuntime, type HermesSurfaceContext } from "./hermes-runtime";
import { IntegrationStartup } from "./integration-startup";

const Startup = new IntegrationStartup();
let Stopping = false;

export function stopWorkspaceIntegrationStartup() {
    Stopping = true;
}

export function workspaceIntegrationStartupStatus() {
    return Startup.snapshot();
}

export async function savedBlenderScene(tabId: string): Promise<string> {
    const tab = await ClientService.GetTab(tabId);
    const blocks = await Promise.all((tab?.blockids ?? []).map((id) => ObjectService.GetObject(`block:${id}`)));
    const scenes = new Set(
        blocks
            .filter((block: Block) => block?.meta?.view === "blenderproject")
            .map((block: Block) => block.meta["blender:scene"])
            .filter((scene): scene is string => typeof scene === "string" && !!scene)
    );
    if (scenes.size > 1) throw new Error("Blend startup needs one shared project. Open the intended Blend project.");
    return scenes.values().next().value;
}

export function startWorkspaceIntegrations(
    sender: WebContents,
    context: HermesSurfaceContext,
    widgets: Record<string, unknown>
) {
    if (Stopping) return Promise.resolve(Startup.snapshot());
    // Ownership is known here, before restored media surfaces request their engines.
    return Startup.start({
        kronrender: () => ensureKronRender(),
        kronflow: () => HermesRuntime.prewarmWorkflows(context, widgets),
        blend: async () => {
            const scene = await savedBlenderScene(context.tabId);
            if (Stopping || sender.isDestroyed()) throw new Error("The startup workspace closed.");
            return requestBlenderWorkspace(sender, { operation: "start", payload: { embedded: true, scene } });
        },
    });
}
