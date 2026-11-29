// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { expect, it, vi } from "vitest";
import { inspectGoogleProviderGrant } from "./google-provider-grant";
import { GoogleWorkspaceScopes } from "./google-workspace-oauth";

it("checks granted scopes and Google's expiry without putting access tokens in URLs", async () => {
    const fetcher = vi.fn(async (_url: string, _options?: RequestInit) =>
        Response.json({ scope: GoogleWorkspaceScopes.join(" "), expires_in: "1800" })
    );
    const before = Date.now();
    const grant = await inspectGoogleProviderGrant("fixture-google-access", fetcher);
    expect(grant.expiresAt).toBeGreaterThanOrEqual(before + 1800000);
    expect(fetcher).toHaveBeenCalledWith(
        "https://oauth2.googleapis.com/tokeninfo",
        expect.objectContaining({ method: "POST", redirect: "error" })
    );
    expect(String(fetcher.mock.calls[0][1].body)).toBe("access_token=fixture-google-access");
});
it("rejects partial consent and invalid expiry", async () => {
    await expect(
        inspectGoogleProviderGrant("fixture", async () => Response.json({ scope: "openid email", expires_in: 3600 }))
    ).rejects.toThrow("all Gmail and Calendar permissions");
    for (const expires_in of [0, -1, "bad", 999999999]) {
        await expect(
            inspectGoogleProviderGrant("fixture", async () =>
                Response.json({ scope: GoogleWorkspaceScopes.join(" "), expires_in })
            )
        ).rejects.toThrow("expired or invalid");
    }
});
