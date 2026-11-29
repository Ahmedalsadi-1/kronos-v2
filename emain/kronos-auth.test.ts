// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ path: "", openExternal: vi.fn() }));
vi.mock("electron", () => ({
    app: { getPath: () => mock.path },
    safeStorage: {
        isEncryptionAvailable: () => true,
        getSelectedStorageBackend: () => "keychain",
        encryptString: (text: string) => Buffer.from("fixture:" + text),
        decryptString: (contents: Buffer) => contents.toString().slice("fixture:".length),
    },
    shell: { openExternal: mock.openExternal },
}));

const session = {
    access_token: "fixture-access",
    refresh_token: "fixture-refresh",
    user: { id: "fixture", email: "test@example.com" },
};
const publicStatus = { configured: true, account: { email: "test@example.com" } };

it.each([
    ["https://lh3.googleusercontent.com/a/avatar", true],
    ["https://avatars.githubusercontent.com/u/123", true],
    ["http://127.0.0.1/private", false],
    ["https://untrusted.example/avatar", false],
])("only returns supported public provider photos: %s", async (avatarURL, allowed) => {
    vi.stubGlobal(
        "fetch",
        vi.fn(async () =>
            Response.json({
                ...session,
                user: { ...session.user, user_metadata: { full_name: "Test User", avatar_url: avatarURL } },
            })
        )
    );
    const { kronosAccount } = await import("./kronos-auth");
    await kronosAccount({ action: "send-code", email: "test@example.com" });
    const status = await kronosAccount({ action: "verify-code", code: "123456" });
    expect(status.account.name).toBe("Test User");
    expect(status.account.avatarURL).toBe(allowed ? avatarURL : undefined);
    expect(JSON.stringify(status)).not.toContain("fixture-refresh");
    expect(JSON.stringify(status)).not.toContain("fixture-access");
});

beforeEach(async () => {
    vi.resetModules();
    mock.path = await mkdtemp(path.join(os.tmpdir(), "kronos-auth-test-"));
    vi.stubEnv("KRONOS_SUPABASE_URL", "https://fixture.supabase.co");
    vi.stubEnv("KRONOS_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_fixture");
    mock.openExternal.mockReset();
});

afterEach(async () => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    await rm(mock.path, { recursive: true, force: true });
});

it.each(["google", "github"] as const)(
    "accepts a %s callback and exchanges the matching PKCE verifier",
    async (provider) => {
        const network = globalThis.fetch;
        let challenge = "";
        mock.openExternal.mockImplementation(async (href: string) => {
            const authorization = new URL(href);
            expect(authorization.origin).toBe("https://fixture.supabase.co");
            expect(authorization.searchParams.get("provider")).toBe(provider);
            expect(authorization.searchParams.has("scopes")).toBe(false);
            expect(authorization.searchParams.has("access_type")).toBe(false);
            challenge = authorization.searchParams.get("code_challenge");
            const redirect = new URL(authorization.searchParams.get("redirect_to"));
            expect(redirect.hostname).toBe("127.0.0.1");
            expect((await network(new URL("/incorrect", redirect))).status).toBe(404);
            redirect.searchParams.set("code", "fixture-code");
            expect((await network(redirect)).status).toBe(200);
        });
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url, options) => {
                expect(url).toBe("https://fixture.supabase.co/auth/v1/token?grant_type=pkce");
                const payload = JSON.parse(options.body);
                expect(payload.auth_code).toBe("fixture-code");
                expect(createHash("sha256").update(payload.code_verifier).digest("base64url")).toBe(challenge);
                return Response.json(session);
            })
        );
        const { kronosAccount } = await import("./kronos-auth");
        expect(await kronosAccount({ action: "provider", provider })).toEqual(publicStatus);
        const saved = await readFile(path.join(mock.path, "kronos-account"), "utf8");
        expect(saved).toContain("fixture-refresh");
        expect(saved).not.toContain("fixture-access");
    }
);

it("verifies the email code, restores the session, and removes it on sign-out", async () => {
    const fetcher = vi.fn(async (url: string) =>
        url.endsWith("/otp") || url.includes("/logout") ? new Response(null, { status: 204 }) : Response.json(session)
    );
    vi.stubGlobal("fetch", fetcher);
    const { kronosAccount } = await import("./kronos-auth");
    await expect(kronosAccount({ action: "verify-code", code: "123456" })).rejects.toThrow("code sent");
    await kronosAccount({ action: "send-code", email: "Test@Example.com" });
    expect(await kronosAccount({ action: "verify-code", code: "123456" })).toEqual(publicStatus);
    expect(fetcher).toHaveBeenCalledWith(
        "https://fixture.supabase.co/auth/v1/verify",
        expect.objectContaining({
            body: JSON.stringify({ email: "test@example.com", token: "123456", type: "email" }),
        })
    );
    vi.resetModules();
    const restored = await import("./kronos-auth");
    expect(await restored.kronosAccount({ action: "status" })).toEqual(publicStatus);
    expect(await restored.kronosAccount({ action: "sign-out" })).toEqual({ configured: true, account: null });
    await expect(readFile(path.join(mock.path, "kronos-account"))).rejects.toMatchObject({ code: "ENOENT" });
});

async function setupGoogleConnectionFlow(
    providerSession = {
        ...session,
        provider_token: "fixture-google-access",
        provider_refresh_token: "fixture-google-refresh",
    }
) {
    const network = globalThis.fetch;
    const authorizations: URL[] = [];
    mock.openExternal.mockImplementation(async (href: string) => {
        const authorization = new URL(href);
        authorizations.push(authorization);
        const redirect = new URL(authorization.searchParams.get("redirect_to"));
        redirect.searchParams.set("code", "fixture-code");
        expect((await network(redirect)).status).toBe(200);
    });
    const fetcher = vi.fn(async (url: string, options?: RequestInit) => {
        if (url.endsWith("/otp") || url.includes("/logout")) return new Response(null, { status: 204 });
        if (url.includes("grant_type=pkce")) return Response.json(providerSession);
        if (url === "https://oauth2.googleapis.com/tokeninfo") {
            const { GoogleWorkspaceScopes } = await import("./google-workspace-oauth");
            expect(String(options.body)).toContain("access_token=fixture-google-access");
            return Response.json({ scope: GoogleWorkspaceScopes.join(" "), expires_in: 1800 });
        }
        return Response.json(session);
    });
    vi.stubGlobal("fetch", fetcher);
    const auth = await import("./kronos-auth");
    await auth.kronosAccount({ action: "send-code", email: "test@example.com" });
    await auth.kronosAccount({ action: "verify-code", code: "123456" });
    return { auth, fetcher, authorizations };
}

it("connects Google through the onboarding provider with extra scopes and keeps provider tokens out of public account status", async () => {
    const { auth, authorizations } = await setupGoogleConnectionFlow();
    const grant = await auth.authorizeKronosGoogleWorkspace();
    const url = authorizations[0];
    expect(url.origin).toBe("https://fixture.supabase.co");
    expect(url.searchParams.get("provider")).toBe("google");
    expect(url.searchParams.get("scopes")).toContain("https://www.googleapis.com/auth/gmail.modify");
    expect(url.searchParams.get("scopes")).toContain("https://www.googleapis.com/auth/calendar.events");
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("prompt")).toContain("consent");
    expect(grant).toMatchObject({
        accessToken: "fixture-google-access",
        refreshToken: "fixture-google-refresh",
        kronosUserId: "fixture",
        authOrigin: "https://fixture.supabase.co",
    });
    expect(await auth.kronosAccount({ action: "status" })).toEqual(publicStatus);
    expect(await auth.isCurrentKronosGoogleGrant(grant)).toBe(true);
    expect(await auth.isCurrentKronosGoogleGrant({ ...grant, kronosUserId: "another-user" })).toBe(false);
    expect(await auth.isCurrentKronosGoogleGrant({ ...grant, authOrigin: "https://other.supabase.co" })).toBe(false);
    expect(await readFile(path.join(mock.path, "kronos-account"), "utf8")).not.toContain("fixture-google");
});

it("does not switch the KronOS user if a different Google account is selected", async () => {
    const { auth } = await setupGoogleConnectionFlow({
        ...session,
        user: { ...session.user, id: "another-user" },
        provider_token: "fixture-google-access",
        provider_refresh_token: "fixture-google-refresh",
    });
    await expect(auth.authorizeKronosGoogleWorkspace()).rejects.toThrow("current KronOS account");
    expect(await auth.kronosAccount({ action: "status" })).toEqual(publicStatus);
});

it("requires an existing KronOS session and explicit Google provider access", async () => {
    const { authorizeKronosGoogleWorkspace } = await import("./kronos-auth");
    await expect(authorizeKronosGoogleWorkspace()).rejects.toThrow("Sign in to KronOS");
    const { auth } = await setupGoogleConnectionFlow({ ...session, provider_token: "", provider_refresh_token: "" });
    await expect(auth.authorizeKronosGoogleWorkspace()).rejects.toThrow("service access");
});

it("rejects Google grants completed after the KronOS account signs out", async () => {
    const { auth, fetcher } = await setupGoogleConnectionFlow();
    const original = fetcher.getMockImplementation();
    fetcher.mockImplementation(async (url, options) => {
        if (url === "https://oauth2.googleapis.com/tokeninfo") await auth.kronosAccount({ action: "sign-out" });
        return original(url, options);
    });
    await expect(auth.authorizeKronosGoogleWorkspace()).rejects.toThrow("account changed");
    expect((await auth.kronosAccount({ action: "status" })).account).toBeNull();
});

it("uses distinct Supabase and Google refresh tokens and handles an undeployed refresh endpoint", async () => {
    const { auth, fetcher } = await setupGoogleConnectionFlow();
    const previous = await auth.authorizeKronosGoogleWorkspace();
    const original = fetcher.getMockImplementation();
    fetcher.mockImplementation(async (url, options) => {
        if (url.includes("grant_type=refresh_token")) {
            expect(JSON.parse(options.body as string).refresh_token).toBe("fixture-refresh");
            return Response.json({
                ...session,
                access_token: "fresh-supabase-session",
                refresh_token: "rotated-supabase-refresh",
            });
        }
        if (url.endsWith("/functions/v1/google-token-refresh")) {
            expect((options.headers as Record<string, string>).Authorization).toBe("Bearer fresh-supabase-session");
            expect(JSON.parse(options.body as string)).toEqual({ refreshToken: "fixture-google-refresh" });
            return Response.json({ accessToken: "fixture-google-access" });
        }
        return original(url, options);
    });
    const refreshed = await auth.refreshKronosGoogleWorkspace(previous);
    expect(refreshed.kronosRefreshToken).toBe("rotated-supabase-refresh");
    expect(refreshed.refreshToken).toBe("fixture-google-refresh");
    fetcher.mockImplementation(async (url, options) => {
        if (url.endsWith("/functions/v1/google-token-refresh"))
            return Response.json({ error: "not found" }, { status: 404 });
        return url.includes("grant_type=refresh_token") ? Response.json(session) : original(url, options);
    });
    await expect(auth.refreshKronosGoogleWorkspace(refreshed)).rejects.toThrow("Reconnect Google");
});
