// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { GoogleWorkspaceScopes } from "./google-workspace-oauth";
import type { GoogleTokens } from "./google-workspace-service";

export async function inspectGoogleProviderGrant(
    accessToken: string,
    fetcher: typeof fetch
): Promise<Pick<GoogleTokens, "expiresAt" | "scope">> {
    const response = await fetcher("https://oauth2.googleapis.com/tokeninfo", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ access_token: accessToken }),
        redirect: "error",
        signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Google could not verify this authorization. Try connecting again.");
    const info = await response.json();
    const scopes = typeof info.scope === "string" ? info.scope.split(/\s+/) : [];
    if (!GoogleWorkspaceScopes.every((scope) => scopes.includes(scope))) {
        throw new Error(
            "Google did not grant all Gmail and Calendar permissions. Reconnect and approve the requested access."
        );
    }
    const expiresIn = Number(info.expires_in);
    if (!Number.isFinite(expiresIn) || expiresIn <= 60 || expiresIn > 86400) {
        throw new Error("Google returned an expired or invalid authorization. Try connecting again.");
    }
    return { expiresAt: Date.now() + expiresIn * 1000, scope: scopes.join(" ") };
}
