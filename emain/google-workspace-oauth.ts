// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { GoogleOAuthClient, GoogleTokens } from "./google-workspace-service";

export const GoogleWorkspaceScopes = [
    "https://www.googleapis.com/auth/gmail.modify",
    "https://www.googleapis.com/auth/calendar.events",
    "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
];

export function googlePkce() {
    const verifier = randomBytes(48).toString("base64url");
    return {
        verifier,
        challenge: createHash("sha256").update(verifier).digest("base64url"),
        state: randomBytes(32).toString("base64url"),
    };
}

export function googleAuthorizationUrl(clientId: string, redirectUri: string, flow: ReturnType<typeof googlePkce>) {
    return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: GoogleWorkspaceScopes.join(" "), access_type: "offline", prompt: "consent", code_challenge: flow.challenge, code_challenge_method: "S256", state: flow.state })}`;
}

export async function authorizeGoogleDesktop(
    client: GoogleOAuthClient,
    options: {
        openExternal: (url: string) => Promise<unknown>;
        fetch: typeof fetch;
        timeoutMs?: number;
        now?: () => number;
    }
): Promise<GoogleTokens> {
    const flow = googlePkce();
    const server = createServer();
    server.headersTimeout = 10000;
    server.requestTimeout = 10000;
    await new Promise<void>((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", () => {
            server.removeListener("error", reject);
            resolve();
        });
    });
    const redirectUri = `http://127.0.0.1:${(server.address() as AddressInfo).port}/oauth2callback`;
    let finish: (error?: Error, code?: string) => void;
    const callback = new Promise<string>((resolve, reject) => {
        const timer = setTimeout(
            () => finish(new Error("Google sign-in timed out. Try connecting again.")),
            options.timeoutMs || 180000
        );
        timer.unref();
        finish = (error, code) => {
            clearTimeout(timer);
            server.close();
            if (error) server.closeAllConnections();
            error ? reject(error) : resolve(code);
        };
        server.on("error", (error) => finish(error));
        server.on("request", (request, response) => {
            let url: URL;
            try {
                url = new URL(request.url || "/", redirectUri);
            } catch {
                response.writeHead(400);
                response.end();
                return;
            }
            if (
                request.method !== "GET" ||
                request.headers.host !== new URL(redirectUri).host ||
                url.pathname !== "/oauth2callback"
            ) {
                response.writeHead(404);
                response.end();
                return;
            }
            if (url.searchParams.get("state") !== flow.state) {
                response.writeHead(400);
                response.end("Invalid sign-in state.");
                return;
            }
            response.writeHead(200, {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "no-store",
                "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
            });
            const end = (error?: Error, code?: string) => {
                response.once("finish", () => finish(error, code));
                response.end(
                    "<!doctype html><title>KronOS Google sign-in</title><p>You can return to KronOS and close this tab.</p>"
                );
            };
            if (url.searchParams.has("error")) {
                end(new Error("Google sign-in was cancelled or declined."));
                return;
            }
            const code = url.searchParams.get("code");
            if (!code || code.length > 4096) {
                end(new Error("Google sign-in did not return a valid authorization code."));
                return;
            }
            end(undefined, code);
        });
    });
    try {
        await options.openExternal(googleAuthorizationUrl(client.clientId, redirectUri, flow));
        const code = await callback;
        const response = await options.fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                client_id: client.clientId,
                ...(client.clientSecret ? { client_secret: client.clientSecret } : {}),
                code,
                code_verifier: flow.verifier,
                redirect_uri: redirectUri,
                grant_type: "authorization_code",
            }),
            signal: AbortSignal.timeout(30000),
            redirect: "error",
        });
        if (!response.ok)
            throw new Error("Google could not complete sign-in. Check the Desktop OAuth client configuration.");
        const body = await response.json();
        if (typeof body.access_token !== "string" || typeof body.refresh_token !== "string")
            throw new Error("Google did not grant persistent access. Reconnect and grant the requested permissions.");
        return {
            accessToken: body.access_token,
            refreshToken: body.refresh_token,
            expiresAt: (options.now || Date.now)() + Number(body.expires_in || 3600) * 1000,
            scope: body.scope,
        };
    } catch (error) {
        finish(error instanceof Error ? error : new Error("Google sign-in failed."));
        await callback.catch(() => {});
        throw error;
    } finally {
        server.close();
        server.closeAllConnections();
    }
}
