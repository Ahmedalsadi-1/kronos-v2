// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { WindowService, WorkspaceService } from "@/app/store/services";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getOrCreateWebViewForTab } from "./emain-tabview";
import { WaveBrowserWindow } from "./emain-window";

vi.mock("electron", () => ({
    BaseWindow: class {},
    ipcMain: { on: vi.fn(), handle: vi.fn() },
}));
vi.mock("@/app/store/services", () => ({
    ClientService: {},
    ObjectService: {},
    WindowService: { SwitchWorkspace: vi.fn() },
    WorkspaceService: { CloseTab: vi.fn(), CreateTab: vi.fn() },
}));
vi.mock("@/app/store/wshclientapi", () => ({ RpcApi: {} }));
vi.mock("@/util/util", () => ({}));
vi.mock("./emain-events", () => ({}));
vi.mock("./emain-activity", () => ({}));
vi.mock("./emain-log", () => ({}));
vi.mock("./emain-platform", () => ({}));
vi.mock("./emain-tabview", () => ({ getOrCreateWebViewForTab: vi.fn() }));
vi.mock("./emain-util", () => ({}));
vi.mock("./emain-wsh", () => ({}));
vi.mock("./os-overview-gestures", () => ({}));
vi.mock("./updater", () => ({}));
vi.mock("./workspace-activation", () => ({}));

describe("window action queue", () => {
    beforeEach(() => vi.clearAllMocks());

    function fixture(first: Record<string, unknown>) {
        const tab = { waveTabId: "next-tab" };
        const window = Object.assign(Object.create(WaveBrowserWindow.prototype), {
            actionQueue: [first, { op: "createtab" }],
            waveWindowId: "window",
            workspaceId: "workspace",
            isDestroyed: () => false,
            setTabViewIntoWindow: vi.fn(),
            removeTabViewLater: vi.fn(),
            finalizePositioning: vi.fn(),
        });
        vi.mocked(WorkspaceService.CreateTab).mockResolvedValue("next-tab");
        vi.mocked(getOrCreateWebViewForTab).mockResolvedValue([tab as any, true]);
        return window;
    }

    it.each([null, {}])("drains queued work after close-tab returns %j", async (result) => {
        const window = fixture({ op: "closetab", tabId: "closed-tab" });
        vi.mocked(WorkspaceService.CloseTab).mockResolvedValue(result as any);
        await window.processActionQueue();
        expect(WorkspaceService.CreateTab).toHaveBeenCalledOnce();
        expect(window.setTabViewIntoWindow).toHaveBeenCalledOnce();
        expect(window.actionQueue).toEqual([]);
    });

    it("drains queued work when a workspace switch has no result", async () => {
        const window = fixture({ op: "switchworkspace", workspaceId: "missing" });
        vi.mocked(WindowService.SwitchWorkspace).mockResolvedValue(null);
        await window.processActionQueue();
        expect(WorkspaceService.CreateTab).toHaveBeenCalledOnce();
        expect(window.actionQueue).toEqual([]);
    });

    it("drains queued work when creating a tab returns no ID", async () => {
        const window = fixture({ op: "createtab" });
        vi.mocked(WorkspaceService.CreateTab).mockResolvedValueOnce(null);
        await window.processActionQueue();
        expect(WorkspaceService.CreateTab).toHaveBeenCalledTimes(2);
        expect(window.setTabViewIntoWindow).toHaveBeenCalledOnce();
        expect(window.actionQueue).toEqual([]);
    });
});
