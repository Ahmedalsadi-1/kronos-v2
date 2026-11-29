// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    tab: vi.fn(),
    block: vi.fn(),
    blend: vi.fn(async () => ({})),
    render: vi.fn(async () => {}),
    flow: vi.fn(async () => ({})),
}));
vi.mock("@/app/store/services", () => ({
    ClientService: { GetTab: mocks.tab },
    ObjectService: { GetObject: mocks.block },
}));
vi.mock("./blender-workspace", () => ({ requestBlenderWorkspace: mocks.blend }));
vi.mock("./comfyui-runtime", () => ({ ensureKronRender: mocks.render }));
vi.mock("./hermes-runtime", () => ({ HermesRuntime: { prewarmWorkflows: mocks.flow } }));

describe("workspace integration startup", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.resetModules();
        mocks.tab.mockResolvedValue({ blockids: [] });
    });

    it("keeps the native project owner and starts services before Blend scene lookup completes", async () => {
        const { startWorkspaceIntegrations } = await import("./workspace-integration-startup");
        mocks.tab.mockResolvedValue({ blockids: ["saved"] });
        mocks.block.mockResolvedValue({ meta: { view: "blenderproject", "blender:scene": "/work/project.blend" } });
        const sender = { id: 21, isDestroyed: () => false } as any;
        const context = { workspaceId: "workspace", tabId: "tab" };
        const widgets = { terminal: {} };
        const pending = startWorkspaceIntegrations(sender, context, widgets);
        expect(mocks.render).toHaveBeenCalledTimes(1);
        expect(mocks.flow).toHaveBeenCalledWith(context, widgets);
        expect((await pending).every((state) => state.state === "ready")).toBe(true);
        expect(mocks.blend).toHaveBeenCalledWith(sender, {
            operation: "start",
            payload: { scene: "/work/project.blend", embedded: true },
        });
    });

    it("does not create a wrong scene when restored Blend widgets reference conflicting projects", async () => {
        const { startWorkspaceIntegrations } = await import("./workspace-integration-startup");
        mocks.tab.mockResolvedValue({ blockids: ["first", "second"] });
        mocks.block.mockImplementation(async (id) => ({
            meta: { view: "blenderproject", "blender:scene": `${id}.blend` },
        }));
        const states = await startWorkspaceIntegrations(
            { isDestroyed: () => false } as any,
            {
                workspaceId: "workspace",
                tabId: "tab",
            },
            {}
        );
        expect(states.find((state) => state.id === "blend").state).toBe("failed");
        expect(mocks.blend).not.toHaveBeenCalled();
        expect(states.find((state) => state.id === "kronflow").state).toBe("ready");
    });

    it("does not launch a delayed native project after application shutdown", async () => {
        const { startWorkspaceIntegrations, stopWorkspaceIntegrationStartup } =
            await import("./workspace-integration-startup");
        let finish: (value: unknown) => void;
        mocks.tab.mockImplementation(
            () =>
                new Promise((resolve) => {
                    finish = resolve;
                })
        );
        const pending = startWorkspaceIntegrations(
            { isDestroyed: () => false } as any,
            { workspaceId: "workspace", tabId: "tab" },
            {}
        );
        stopWorkspaceIntegrationStartup();
        finish({ blockids: [] });
        expect((await pending).find((state) => state.id === "blend").state).toBe("failed");
        expect(mocks.blend).not.toHaveBeenCalled();
    });
});
