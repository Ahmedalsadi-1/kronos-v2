// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({
    directory: "",
    handle: vi.fn(),
    configure: vi.fn(),
    browser: vi.fn(),
    authorize: vi.fn(),
    current: vi.fn(),
    broadcast: vi.fn(),
}));
vi.mock("electron", () => ({
    ipcMain: { handle: mock.handle },
    dialog: { showOpenDialog: mock.configure },
    shell: { openExternal: mock.browser },
    safeStorage: {
        isEncryptionAvailable: () => true,
        getSelectedStorageBackend: () => "keychain",
        encryptString: (text: string) => Buffer.from(text).reverse(),
        decryptString: (value: Buffer) => Buffer.from(value).reverse().toString(),
    },
}));
vi.mock("./emain-hud", () => ({ listNativeHudWebContents: () => [] }));
vi.mock("./emain-platform", () => ({ getWaveDataDir: () => mock.directory }));
vi.mock("./emain-tabview", () => ({ getWaveTabViewByWebContentsId: () => ({}) }));
vi.mock("./emain-window", () => ({ getAllWaveWindows: () => [] }));
vi.mock("./google-workspace-caller", () => ({ isTrustedGoogleCaller: () => true }));
vi.mock("./google-workspace-broadcast", () => ({ broadcastGoogleWorkspaceChanged: mock.broadcast }));
vi.mock("./kronos-auth", () => ({
    isKronosAccountConfigured: () => true,
    authorizeKronosGoogleWorkspace: mock.authorize,
    isCurrentKronosGoogleGrant: mock.current,
    refreshKronosGoogleWorkspace: vi.fn(),
}));

beforeEach(async () => {
    vi.clearAllMocks();
    mock.directory = await mkdtemp(path.join(os.tmpdir(), "kronos-google-ipc-"));
    mock.current.mockResolvedValue(true);
    mock.authorize.mockResolvedValue({
        accessToken: "fixture-google-access",
        refreshToken: "fixture-google-refresh",
        expiresAt: Date.now() + 3600000,
        kronosUserId: "owner",
        authOrigin: "https://fixture.supabase.co",
    });
    vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) =>
            Response.json(url.includes("/profile") ? { emailAddress: "owner@example.com" } : { items: [] })
        )
    );
});
afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(mock.directory, { recursive: true, force: true });
});

async function commands() {
    const { registerGoogleWorkspaceIpc } = await import("./google-workspace-ipc");
    registerGoogleWorkspaceIpc();
    const handler = mock.handle.mock.calls.find(([name]) => name === "google-workspace")[1];
    return (input: Record<string, unknown>) => handler({}, input);
}

it("connects via onboarding through the real IPC/service/store wiring without a client import", async () => {
    const command = await commands();
    expect(await command({ action: "status" })).toEqual({ configured: true, connected: false, email: undefined });
    const connected = await command({ action: "connect" });
    expect(connected).toEqual({ configured: true, connected: true, email: "owner@example.com" });
    expect(mock.authorize).toHaveBeenCalledTimes(1);
    expect(mock.configure).not.toHaveBeenCalled();
    expect(mock.browser).not.toHaveBeenCalled();
    expect(JSON.stringify(connected)).not.toContain("fixture-google");
    expect(await command({ action: "calendar.list", expectedEmail: connected.email })).toEqual({
        calendars: [],
        nextPageToken: undefined,
    });
});

it("hides a saved hosted Google grant when the KronOS identity changes", async () => {
    const command = await commands();
    await command({ action: "connect" });
    mock.current.mockResolvedValue(false);
    const status = await command({ action: "status" });
    expect(status.connected).toBe(false);
    expect(status.email).toBeUndefined();
    await expect(command({ action: "calendar.list", expectedEmail: "owner@example.com" })).rejects.toThrow(
        "account changed"
    );
});
