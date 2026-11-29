// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { app, ipcMain, type WebContents } from "electron";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { BlenderWorkspaceRequest } from "../frontend/types/blender";

type BlenderHost = {
    request: (operation: string, payload?: Record<string, unknown>) => Promise<unknown>;
    close: () => Promise<void>;
};
const FocusOwners = new Map<number, string>();
const Owners = new Map<number, { startup: Promise<BlenderHost>; host?: BlenderHost }>();
const Operations = new Set([
    "start",
    "focus",
    "status",
    "state",
    "run_python",
    "scene",
    "select_object",
    "transform_object",
    "scene_edit",
    "animation",
    "embedded",
    "refresh_ui",
    "frame",
    "input",
    "set_editor",
    "detach",
    "stop",
    "native_windows",
    "resolve_section",
    "catalog",
    "set_mode",
    "set_workspace",
    "set_scene",
    "set_space",
    "set_ui_property",
    "set_tool",
    "open_ui",
    "native_menu",
    "invoke_operator",
    "resize",
]);

export function validateBlenderWorkspaceRequest(input: BlenderWorkspaceRequest): void {
    if (!input || !Operations.has(input.operation)) throw new Error("Unknown Blender workspace operation.");
    if (input.payload != null && (typeof input.payload !== "object" || Array.isArray(input.payload))) {
        throw new Error("Invalid Blender workspace payload.");
    }
    if (input.operation === "focus" && typeof input.payload?.active !== "boolean")
        throw new Error("Invalid Blender focus state.");
    if (input.operation === "start" && input.payload?.scene != null && typeof input.payload.scene !== "string") {
        throw new Error("Invalid Blender scene path.");
    }
    if (
        JSON.stringify(input).length >
        (input.operation === "scene" ? 524_288 : input.operation === "run_python" ? 131_072 : 16_384)
    )
        throw new Error("Blender workspace request is too large.");
}

async function stopOwner(id: number): Promise<void> {
    const owner = Owners.get(id);
    Owners.delete(id);
    await owner?.host?.close();
}

export async function requestBlenderWorkspace(sender: WebContents, input: BlenderWorkspaceRequest): Promise<unknown> {
    validateBlenderWorkspaceRequest(input);
    if (input.operation === "status") {
        const owner = Owners.get(sender.id);
        if (!owner) return { running: false };
        const host = await owner.startup;
        try {
            return { running: true, state: await host.request("state") };
        } catch (error) {
            return { running: false, error: String(error.message || error) };
        }
    }
    if (input.operation === "focus") {
        const key = String(input.payload.sectionId || "blender");
        if (input.payload.active) {
            if (!Owners.has(sender.id)) throw new Error("Start the native Blender workspace first.");
            FocusOwners.set(sender.id, key);
            sender.setIgnoreMenuShortcuts(true);
        } else if (FocusOwners.get(sender.id) === key) {
            FocusOwners.delete(sender.id);
            sender.setIgnoreMenuShortcuts(false);
        }
        return { focused: input.payload.active };
    }
    if (input.operation === "stop") {
        FocusOwners.delete(sender.id);
        sender.setIgnoreMenuShortcuts(false);
        await stopOwner(sender.id);
        return { stopped: true };
    }
    if (input.operation === "start" && !Owners.has(sender.id)) {
        const owner = { startup: null as Promise<BlenderHost>, host: undefined as BlenderHost };
        Owners.set(sender.id, owner);
        owner.startup = (async () => {
            const directory = app.isPackaged
                ? path.join(process.resourcesPath, "blender")
                : path.join(app.getAppPath(), "integrations/blender");
            const moduleUrl = pathToFileURL(path.join(directory, "host.mjs")).href;
            const { startBlenderHost } = await import(/* @vite-ignore */ moduleUrl);
            const host: BlenderHost = await startBlenderHost({
                scene: input.payload?.scene,
                embedded: input.payload?.embedded === true,
                captureBinary: app.isPackaged ? path.join(directory, "native-capture") : undefined,
            });
            if (Owners.get(sender.id) !== owner || sender.isDestroyed()) {
                await host.close();
                throw new Error("The Blender workspace closed during startup.");
            }
            owner.host = host;
            return host;
        })();
        owner.startup.catch(() => {
            if (Owners.get(sender.id) === owner) Owners.delete(sender.id);
        });
        sender.once("destroyed", () => {
            FocusOwners.delete(sender.id);
            void stopOwner(sender.id);
        });
        sender.once("will-navigate", () => {
            FocusOwners.delete(sender.id);
            if (!sender.isDestroyed()) sender.setIgnoreMenuShortcuts(false);
            void stopOwner(sender.id);
        });
    }
    const owner = Owners.get(sender.id);
    if (!owner) throw new Error("Start Blender from the Blender Project widget first.");
    const host = await owner.startup;
    if (Owners.get(sender.id) !== owner) throw new Error("Blender workspace ownership changed.");
    return host.request(input.operation === "start" ? "state" : input.operation, input.payload);
}

export function registerBlenderWorkspaceIpc(isTrusted: (sender: WebContents) => boolean): void {
    ipcMain.handle("blender-workspace", async (event, input: BlenderWorkspaceRequest) => {
        if (event.senderFrame !== event.sender.mainFrame || !isTrusted(event.sender)) {
            throw new Error("Blender requires a trusted workspace surface.");
        }
        validateBlenderWorkspaceRequest(input);
        return requestBlenderWorkspace(event.sender, input);
    });
    app.once("before-quit", () => {
        for (const id of Owners.keys()) void stopOwner(id);
    });
}
