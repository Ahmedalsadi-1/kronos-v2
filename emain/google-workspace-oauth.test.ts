// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { isTrustedGoogleCaller } from "./google-workspace-caller";
import { authorizeGoogleDesktop, googleAuthorizationUrl, googlePkce } from "./google-workspace-oauth";

describe("Google desktop OAuth", () => {
    it("uses fresh PKCE/state and restricts the bridge to a known main frame", () => {
        const flow = googlePkce();
        expect(flow.challenge).toBe(createHash("sha256").update(flow.verifier).digest("base64url"));
        expect(googlePkce().state).not.toBe(flow.state);
        const url = new URL(googleAuthorizationUrl("desktop", "http://127.0.0.1:4321/oauth2callback", flow));
        expect(url.origin).toBe("https://accounts.google.com");
        expect(url.searchParams.get("code_challenge_method")).toBe("S256");
        const frame = {};
        const sender = { mainFrame: frame } as Electron.WebContents;
        expect(isTrustedGoogleCaller({ sender, senderFrame: frame as Electron.WebFrameMain }, () => true)).toBe(true);
        expect(isTrustedGoogleCaller({ sender, senderFrame: {} as Electron.WebFrameMain }, () => true)).toBe(false);
        expect(isTrustedGoogleCaller({ sender, senderFrame: frame as Electron.WebFrameMain }, () => false)).toBe(false);
    });
    it("rejects forged loopback state before exchanging a code and closes after a valid callback", async () => {
        const tokenFetch = vi.fn(
            async () => new Response(JSON.stringify({ access_token: "a", refresh_token: "r", expires_in: 3600 }))
        );
        const result = await authorizeGoogleDesktop(
            { clientId: "test.apps.googleusercontent.com" },
            {
                fetch: tokenFetch as unknown as typeof fetch,
                openExternal: async (value) => {
                    const auth = new URL(value);
                    const callback = new URL(auth.searchParams.get("redirect_uri"));
                    expect(callback.hostname).toBe("127.0.0.1");
                    callback.searchParams.set("code", "test-code");
                    callback.searchParams.set("state", "forged");
                    expect((await fetch(callback)).status).toBe(400);
                    expect(tokenFetch).not.toHaveBeenCalled();
                    callback.searchParams.set("state", auth.searchParams.get("state"));
                    const response = await fetch(callback);
                    expect(response.status).toBe(200);
                    expect(await response.text()).toContain("return to KronOS");
                },
            }
        );
        expect(result.refreshToken).toBe("r");
        expect(tokenFetch).toHaveBeenCalledTimes(1);
        const init = tokenFetch.mock.calls[0] as unknown as [string, RequestInit];
        expect(String(init[1].body)).toContain("code_verifier=");
    });
    it("times out without leaking a listener or exchanging a token", async () => {
        const tokenFetch = vi.fn();
        await expect(
            authorizeGoogleDesktop(
                { clientId: "test.apps.googleusercontent.com" },
                { fetch: tokenFetch, openExternal: async () => {}, timeoutMs: 20 }
            )
        ).rejects.toThrow("timed out");
        expect(tokenFetch).not.toHaveBeenCalled();
    });
});
