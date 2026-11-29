// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { afterEach, expect, it, vi } from "vitest";
import { BotDesktopBridge } from "./agent-bot-desktop-bridge";
const fixture = vi.hoisted(() => ({
    workspaces: [] as any[],
    blocks: new Map<string, any[]>(),
    scopes: new Map<string, any>(),
    revoked: [] as string[],
}));
vi.mock("./emain-wsh", () => ({ ElectronWshClient: {} }));
vi.mock("@/app/store/services", () => ({
    WorkspaceService: {
        ListWorkspaces: async () => {
            const entries = fixture.workspaces
                .filter((workspace) => workspace.name && workspace.icon && workspace.color)
                .map((workspace) => ({ workspaceid: workspace.oid }));
            return entries.length ? entries : undefined;
        },
        GetWorkspace: async (id: string) => fixture.workspaces.find((workspace) => workspace.oid === id),
        CreateWorkspace: async (name: string, icon: string, color: string) => {
            const id = `ws-${fixture.workspaces.length}`;
            fixture.workspaces.push({ oid: id, name, icon, color, tabids: [], meta: {} });
            return id;
        },
        CreateTab: async (id: string) => {
            const tab = `${id}-tab`;
            fixture.workspaces.find((workspace) => workspace.oid === id).activetabid = tab;
            fixture.blocks.set(tab, []);
            return tab;
        },
    },
}));
vi.mock("@/app/store/wshclientapi", () => ({
    RpcApi: {
        SetMetaCommand: async (_client: any, { oref, meta }: any) => {
            if (oref.startsWith("workspace:"))
                Object.assign(fixture.workspaces.find((workspace) => workspace.oid === oref.slice(10)).meta, meta);
        },
        GetTabCommand: async (_client: any, id: string) => ({
            blockids: fixture.blocks.get(id).map((block) => block.id),
        }),
        GetMetaCommand: async (_client: any, { oref }: any) =>
            [...fixture.blocks.values()].flat().find((block) => block.id === oref.slice(6)).meta,
        CreateBlockCommand: async (_client: any, { tabid, blockdef }: any) => {
            const id = `${tabid}-${fixture.blocks.get(tabid).length}`;
            fixture.blocks.get(tabid).push({ id, meta: blockdef.meta });
            return `block:${id}`;
        },
    },
}));
vi.mock("./kronterm-tool-server", () => ({
    startKronTermToolServer: async (provider: any, owner: string) => {
        fixture.scopes.set(owner, provider);
        return { url: "http://127.0.0.1:9900/mcp", token: `token-${owner}` };
    },
    revokeKronTermToolCaller: (owner: string) => fixture.revoked.push(owner),
}));
let bridge: BotDesktopBridge;
afterEach(() => {
    bridge?.stop();
    vi.restoreAllMocks();
});
it("authenticates the backend and attaches each bot's tools to its own durable desktop", async () => {
    bridge = new BotDesktopBridge(async () => [
        { id: "first", name: "Research" },
        { id: "second", name: "Build" },
    ]);
    const { url, token } = await bridge.start();
    const call = (botId: string, authorization = `Bearer ${token}`) =>
        fetch(`${url}/bot-desktop`, { method: "POST", headers: { authorization }, body: JSON.stringify({ botId }) });
    expect((await call("first", "Bearer wrong")).status).toBe(401);
    expect(fixture.workspaces).toHaveLength(0);
    const first = await (await call("first")).json();
    const second = await (await call("second")).json();
    expect(first.workspaceId).not.toBe(second.workspaceId);
    expect(first.blockIds).toHaveLength(3);
    expect(await (await call("first")).json()).toEqual(first);
    expect(fixture.workspaces).toHaveLength(2);
    expect(fixture.scopes.get("bot:first")()).toMatchObject({ tabId: first.tabId, workspaceId: first.workspaceId });
    expect(fixture.scopes.get("bot:second")()).toMatchObject({ tabId: second.tabId, workspaceId: second.workspaceId });
    expect((await call("unknown")).status).toBe(503);
    bridge.stop();
    expect(fixture.scopes.get("bot:first")()).toBeNull();
    expect(fixture.revoked).toContain("bot:first");
});

it("does not provision a desktop when its roster request finishes after shutdown", async () => {
    let resolveRoster: (bots: { id: string; name: string }[]) => void;
    bridge = new BotDesktopBridge(() => new Promise((resolve) => (resolveRoster = resolve)));
    const pending = bridge.ensure("late");
    bridge.stop();
    resolveRoster([{ id: "late", name: "Late" }]);
    await expect(pending).rejects.toThrow("Agent workspace is stopping");
    expect(fixture.workspaces.some((workspace) => workspace.name === "Late")).toBe(false);
});

it("does not reactivate a desktop when provisioning finishes after shutdown", async () => {
    const { WorkspaceService } = await import("@/app/store/services");
    let release: () => void;
    const blocked = new Promise<void>((resolve) => (release = resolve));
    const original = WorkspaceService.ListWorkspaces;
    const listing = vi.spyOn(WorkspaceService, "ListWorkspaces").mockImplementationOnce(async () => {
        await blocked;
        return original();
    });
    bridge = new BotDesktopBridge(async () => [{ id: "late-provision", name: "Late provision" }]);
    const pending = bridge.ensure("late-provision");
    await vi.waitFor(() => expect(listing).toHaveBeenCalled());
    bridge.stop();
    release();
    await expect(pending).rejects.toThrow("Agent workspace is stopping");
    expect((bridge as any).active.size).toBe(0);
    listing.mockRestore();
});

it("does not synchronize a late roster after shutdown", async () => {
    let resolveRoster: (bots: { id: string; name: string }[]) => void;
    bridge = new BotDesktopBridge(() => new Promise((resolve) => (resolveRoster = resolve)));
    bridge.synchronize();
    bridge.stop();
    resolveRoster([{ id: "late-sync", name: "Late sync" }]);
    await vi.waitFor(() => expect((bridge as any).syncing).toBe(false));
    expect(fixture.workspaces.some((workspace) => workspace.name === "Late sync")).toBe(false);
    expect((bridge as any).active.size).toBe(0);
});

it("does not retain synchronized desktops that finish provisioning after shutdown", async () => {
    const { WorkspaceService } = await import("@/app/store/services");
    let release: () => void;
    const blocked = new Promise<void>((resolve) => (release = resolve));
    const original = WorkspaceService.ListWorkspaces;
    const listing = vi.spyOn(WorkspaceService, "ListWorkspaces").mockImplementationOnce(async () => {
        await blocked;
        return original();
    });
    bridge = new BotDesktopBridge(async () => [{ id: "late-sync-provision", name: "Late sync provision" }]);
    bridge.synchronize();
    await vi.waitFor(() => expect(listing).toHaveBeenCalled());
    bridge.stop();
    release();
    await vi.waitFor(() => expect((bridge as any).syncing).toBe(false));
    expect((bridge as any).active.size).toBe(0);
    listing.mockRestore();
});
