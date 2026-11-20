// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it, vi } from "vitest";
import { broadcastGoogleWorkspaceChanged } from "./google-workspace-broadcast";
import { GoogleWorkspaceService, type GoogleStoredAccount } from "./google-workspace-service";

describe("Google account changes across windows", () => {
    it("notifies all live unique app/HUD targets with status only", () => {
        const main = { id: 1, isDestroyed: () => false, send: vi.fn() };
        const hud = { id: 2, isDestroyed: () => false, send: vi.fn() };
        const gone = { id: 3, isDestroyed: () => true, send: vi.fn() };
        broadcastGoogleWorkspaceChanged({ configured: true, connected: false }, [main, hud, main, gone]);
        expect(main.send).toHaveBeenCalledExactlyOnceWith("google-workspace-changed", {
            configured: true,
            connected: false,
            email: undefined,
        });
        expect(hud.send).toHaveBeenCalledTimes(1);
        expect(gone.send).not.toHaveBeenCalled();
    });
    it("emits disconnected/configured status changes after persisted account mutations", async () => {
        let account: GoogleStoredAccount = {
            client: { clientId: "a.apps.googleusercontent.com" },
            email: "owner@example.com",
            tokens: { accessToken: "private", expiresAt: Date.now() + 3600000 },
        };
        const notify = vi.fn(() => {
            expect(account.tokens).toBeUndefined();
        });
        const service = new GoogleWorkspaceService({
            read: async () => account,
            write: async (value) => {
                account = value;
            },
            configure: async () => undefined,
            authorize: async () => undefined,
            fetch: vi.fn(),
            onStatusChanged: notify,
        });
        await service.command({ action: "disconnect" });
        expect(notify).toHaveBeenCalledExactlyOnceWith({ configured: true, connected: false, email: undefined });
    });
});
