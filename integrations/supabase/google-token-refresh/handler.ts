// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
export type GoogleRefreshDependencies = {
    supabaseUrl: string;
    publicKey: string;
    googleClientId: string;
    googleClientSecret: string;
    fetch: typeof fetch;
};

export function createGoogleRefreshHandler(deps: GoogleRefreshDependencies) {
    const reply = (status: number, body: Record<string, unknown>) =>
        Response.json(body, {
            status,
            headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
        });
    return async (request: Request): Promise<Response> => {
        if (request.method !== "POST") return reply(405, { error: "Use POST." });
        const authorization = request.headers.get("Authorization") || "";
        if (!/^Bearer [^\s]{1,8192}$/.test(authorization)) return reply(401, { error: "Sign in to KronOS." });
        if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json"))
            return reply(415, { error: "Use JSON." });
        try {
            const reader = request.body?.getReader();
            if (!reader) return reply(400, { error: "Missing request body." });
            const chunks: Uint8Array[] = [];
            let size = 0;
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                size += value.length;
                if (size > 16384) {
                    await reader.cancel();
                    return reply(413, { error: "Request too large." });
                }
                chunks.push(value);
            }
            const bytes = new Uint8Array(size);
            let offset = 0;
            for (const chunk of chunks) {
                bytes.set(chunk, offset);
                offset += chunk.length;
            }
            const body = JSON.parse(new TextDecoder().decode(bytes));
            if (
                typeof body.refreshToken !== "string" ||
                body.refreshToken.length < 1 ||
                body.refreshToken.length > 8192
            )
                return reply(400, { error: "Invalid refresh request." });
            const userResponse = await deps.fetch(deps.supabaseUrl + "/auth/v1/user", {
                headers: { apikey: deps.publicKey, Authorization: authorization },
                redirect: "error",
                signal: AbortSignal.timeout(15000),
            });
            if (!userResponse.ok) return reply(401, { error: "Sign in to KronOS again." });
            const user = await userResponse.json();
            // Provider identity comes from the verified Auth response, never editable user_metadata.
            const subjects = Array.isArray(user.identities)
                ? user.identities
                      .filter((identity: any) => identity.provider === "google")
                      .map((identity: any) => identity.identity_data?.sub)
                      .filter((sub: unknown) => typeof sub === "string")
                : [];
            if (!user.id || subjects.length === 0)
                return reply(403, { error: "Connect the Google identity linked to your KronOS account." });
            if (!deps.googleClientId || !deps.googleClientSecret)
                return reply(503, { error: "Google refresh is not configured." });
            const googleResponse = await deps.fetch("https://oauth2.googleapis.com/token", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({
                    grant_type: "refresh_token",
                    client_id: deps.googleClientId,
                    client_secret: deps.googleClientSecret,
                    refresh_token: body.refreshToken,
                }),
                redirect: "error",
                signal: AbortSignal.timeout(15000),
            });
            if (!googleResponse.ok) return reply(401, { error: "Reconnect Google." });
            const grant = await googleResponse.json();
            if (typeof grant.access_token !== "string" || !grant.access_token || grant.access_token.length > 16384)
                return reply(502, { error: "Google did not return access." });
            const identityResponse = await deps.fetch("https://openidconnect.googleapis.com/v1/userinfo", {
                headers: { Authorization: `Bearer ${grant.access_token}` },
                redirect: "error",
                signal: AbortSignal.timeout(15000),
            });
            if (!identityResponse.ok) return reply(403, { error: "Reconnect Google." });
            const identity = await identityResponse.json();
            if (!subjects.includes(identity.sub))
                return reply(403, { error: "The Google account does not match your KronOS identity." });
            return reply(200, { accessToken: grant.access_token });
        } catch {
            return reply(400, { error: "Could not refresh Google. Reconnect from Connections." });
        }
    };
}
