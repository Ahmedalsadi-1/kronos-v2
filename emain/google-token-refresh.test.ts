// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { expect, it, vi } from "vitest";
import { createGoogleRefreshHandler } from "../integrations/supabase/google-token-refresh/handler";

function harness(subject = "google-owner", linked = "google-owner") {
    const fetcher = vi.fn(async (url: string) => {
        if (url.endsWith("/auth/v1/user"))
            return Response.json({
                id: "owner",
                identities: [{ provider: "google", identity_data: { sub: linked } }],
                user_metadata: { sub: subject },
            });
        if (url.endsWith("/token")) return Response.json({ access_token: "fixture-google-access" });
        if (url.endsWith("/userinfo")) return Response.json({ sub: subject });
        throw new Error("Unexpected endpoint");
    });
    return {
        fetcher,
        handler: createGoogleRefreshHandler({
            supabaseUrl: "https://fixture.supabase.co",
            publicKey: "fixture-public",
            googleClientId: "fixture-client",
            googleClientSecret: "fixture-server-secret",
            fetch: fetcher,
        }),
    };
}
const request = (
    headers = { Authorization: "Bearer fixture-session", "Content-Type": "application/json" },
    body = JSON.stringify({ refreshToken: "fixture-google-refresh" })
) => new Request("https://fixture.supabase.co/functions/v1/google-token-refresh", { method: "POST", headers, body });

it("validates the session and provider subject before returning only Google access", async () => {
    const { handler, fetcher } = harness();
    const response = await handler(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ accessToken: "fixture-google-access" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
        "https://fixture.supabase.co/auth/v1/user",
        "https://oauth2.googleapis.com/token",
        "https://openidconnect.googleapis.com/v1/userinfo",
    ]);
});
it("refuses another Google subject even when editable metadata claims it", async () => {
    const { handler } = harness("another-google", "google-owner");
    const response = await handler(request());
    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain("fixture-google-access");
});
it("rejects missing auth and oversized input before making provider requests", async () => {
    const { handler, fetcher } = harness();
    expect((await handler(request({ Authorization: "", "Content-Type": "application/json" }))).status).toBe(401);
    expect((await handler(request(undefined, "x".repeat(17000)))).status).toBe(413);
    expect(fetcher).not.toHaveBeenCalled();
});
it("rejects an expired Supabase session without using Google's client secret", async () => {
    const { handler, fetcher } = harness();
    fetcher.mockResolvedValueOnce(Response.json({ error: "expired" }, { status: 401 }));
    expect((await handler(request())).status).toBe(401);
    expect(fetcher).toHaveBeenCalledTimes(1);
});
