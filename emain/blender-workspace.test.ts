// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it, vi } from "vitest";
import { registerBlenderWorkspaceIpc, requestBlenderWorkspace, validateBlenderWorkspaceRequest } from "./blender-workspace";

const mocks = vi.hoisted(() => ({ handlers: new Map<string, any>() }));
vi.mock("electron", () => ({
    app: { once: vi.fn() },
    ipcMain: { handle: (name, handler) => mocks.handlers.set(name, handler) },
}));

describe("Blender workspace boundary", () => {
    it("agent status never starts a new project and mutations require the canvas owner", async () => {
        const sender = { id: 909, mainFrame: {} } as any;
        expect(await requestBlenderWorkspace(sender, { operation: "status" })).toEqual({ running: false });
        await expect(requestBlenderWorkspace(sender, { operation: "run_python", payload: { code: "result = 3" } })).rejects.toThrow("Start Blender");
        expect(await requestBlenderWorkspace({ id: 910 } as any, { operation: "status" })).toEqual({ running: false });
    });

    it("rejects unknown commands, non-object payloads and oversized messages", () => {
        expect(() => validateBlenderWorkspaceRequest({ operation: "eval" } as any)).toThrow("Unknown");
        expect(() => validateBlenderWorkspaceRequest({ operation: "state", payload: [] } as any)).toThrow("payload");
        expect(() =>
            validateBlenderWorkspaceRequest({ operation: "input", payload: { text: "x".repeat(20_000) } })
        ).toThrow("large");
        expect(() =>
            validateBlenderWorkspaceRequest({ operation: "frame", payload: { windowId: "1", areaId: "2" } })
        ).not.toThrow();
    });
    it("bounds scene cache manifests separately from interactive input", () => {
        expect(() =>
            validateBlenderWorkspaceRequest({
                operation: "scene",
                payload: { knownGeometry: { object: "x".repeat(30_000) } },
            })
        ).not.toThrow();
        expect(() =>
            validateBlenderWorkspaceRequest({
                operation: "scene",
                payload: { knownGeometry: { object: "x".repeat(524_288) } },
            })
        ).toThrow("large");
    });
    it("denies guest frames and untrusted owners before starting any native runtime", async () => {
        const sender = { id: 100, mainFrame: {} };
        registerBlenderWorkspaceIpc(() => false);
        const handle = mocks.handlers.get("blender-workspace");
        await expect(handle({ sender, senderFrame: sender.mainFrame }, { operation: "start" })).rejects.toThrow(
            "trusted"
        );
        registerBlenderWorkspaceIpc(() => true);
        await expect(
            mocks.handlers.get("blender-workspace")({ sender, senderFrame: {} }, { operation: "start" })
        ).rejects.toThrow("trusted");
    });
    it("does not start Blender implicitly when a persisted editor asks for a frame", async () => {
        const sender = { id: 101, mainFrame: {} };
        registerBlenderWorkspaceIpc(() => true);
        await expect(
            mocks.handlers.get("blender-workspace")(
                { sender, senderFrame: sender.mainFrame },
                { operation: "frame", payload: {} }
            )
        ).rejects.toThrow("Start Blender");
    });
});
