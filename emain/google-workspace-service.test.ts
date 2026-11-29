// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it, vi } from "vitest";
import {
    GoogleWorkspaceService,
    googleRawMail,
    normalizeGoogleEvent,
    normalizeGoogleMail,
    parseGoogleClient,
    validateGoogleCommand,
    type GoogleStoredAccount,
} from "./google-workspace-service";

const Send = {
    action: "mail.send" as const,
    expectedEmail: "owner@example.com",
    requestId: "a4e22724-ec3f-4fc4-9ab6-270dc7f0aa60",
    to: "reader@example.com",
    subject: "Hello café",
    body: "A real message body",
};
function harness(fetcher = vi.fn(async () => new Response(JSON.stringify({ id: "sent1", threadId: "thread1" })))) {
    let saved: GoogleStoredAccount = {
        client: { clientId: "test.apps.googleusercontent.com" },
        tokens: { accessToken: "private-access", refreshToken: "private-refresh", expiresAt: Date.now() + 3600000 },
        email: "owner@example.com",
    };
    const service = new GoogleWorkspaceService({
        read: async () => structuredClone(saved),
        write: async (value) => {
            saved = structuredClone(value);
        },
        configure: async () => undefined,
        authorize: async () => saved.tokens,
        fetch: fetcher as unknown as typeof fetch,
    });
    return {
        service,
        fetcher,
        saved: () => saved,
        replace: (value: GoogleStoredAccount) => {
            saved = value;
        },
    };
}

describe("Google workspace provider", () => {
    it("preserves the calendar timezone for all-day event conflict checks", () => {
        const event = normalizeGoogleEvent(
            { id: "day1", start: { date: "2026-11-20" }, end: { date: "2026-11-21" } },
            "America/New_York"
        );
        expect(event).toMatchObject({
            allDay: true,
            start: "2026-11-20",
            end: "2026-11-21",
            timeZone: "America/New_York",
        });
    });
    it("reads the full HTML-only message as inert text without loading trackers or exposing scripts", () => {
        const normalized = normalizeGoogleMail({
            id: "html1",
            internalDate: "1795161600000",
            payload: {
                mimeType: "text/html",
                body: {
                    data: Buffer.from(
                        '<html><head><style>hidden</style></head><body><h1>Invoice</h1><p>Complete &amp; readable body</p><img src="https://tracker.example/pixel"><script>bad()</script></body></html>'
                    ).toString("base64url"),
                },
            },
        });
        expect(normalized.body).toContain("Invoice");
        expect(normalized.body).toContain("Complete & readable body");
        expect(normalized.body).not.toContain("bad()");
        expect(normalized.body).not.toContain("tracker.example");
    });
    it("retains pending send receipts while a concurrent token refresh completes", async () => {
        let release: () => void;
        let started: () => void;
        const tokenStarted = new Promise<void>((resolve) => {
            started = resolve;
        });
        const tokenGate = new Promise<void>((resolve) => {
            release = resolve;
        });
        const fetcher = vi.fn(async (url: string) => {
            if (url.includes("oauth2")) {
                started();
                await tokenGate;
                return new Response(JSON.stringify({ access_token: "renewed", expires_in: 3600 }));
            }
            return new Response(
                JSON.stringify(url.includes("messages/send") ? { id: "sent1", threadId: "thread1" } : { items: [] })
            );
        });
        const h = harness(fetcher);
        h.replace({ ...h.saved(), tokens: { ...h.saved().tokens, expiresAt: 1 } });
        const reading = h.service.command({ action: "calendar.list" });
        await tokenStarted;
        const sending = h.service.command(Send);
        await vi.waitFor(() => expect(h.saved().sendReceipts?.[Send.requestId]?.state).toBe("sending"));
        release();
        await Promise.all([reading, sending]);
        expect(h.saved().tokens.accessToken).toBe("renewed");
        expect(h.saved().sendReceipts[Send.requestId].state).toBe("sent");
        await h.service.command(Send);
        expect(fetcher.mock.calls.filter(([url]) => url.includes("messages/send"))).toHaveLength(1);
    });
    it("does not restore tokens when disconnected during an authorization flow", async () => {
        const h = harness();
        let authorizeDone: (tokens: GoogleStoredAccount["tokens"]) => void;
        const service = new GoogleWorkspaceService({
            read: async () => structuredClone(h.saved()),
            write: async (value) => h.replace(value),
            configure: async () => undefined,
            authorize: () =>
                new Promise((resolve) => {
                    authorizeDone = resolve;
                }),
            fetch: h.fetcher as unknown as typeof fetch,
        });
        const pending = service.command({ action: "connect" });
        await vi.waitFor(() => expect(authorizeDone).toBeTypeOf("function"));
        await service.command({ action: "disconnect" });
        authorizeDone({ accessToken: "new", refreshToken: "r", expiresAt: Date.now() + 3600000 });
        await expect(pending).rejects.toThrow("connection changed");
        expect(h.saved().tokens).toBeUndefined();
    });
    it("requires an installed Desktop client and rejects injected headers/arbitrary commands", () => {
        expect(
            parseGoogleClient({ installed: { client_id: "test.apps.googleusercontent.com", client_secret: "s" } })
                .clientId
        ).toContain("googleusercontent.com");
        expect(() => parseGoogleClient({ web: { client_id: "test.apps.googleusercontent.com" } })).toThrow("Desktop");
        expect(() => validateGoogleCommand({ ...Send, to: "target@example.com\r\nBcc: leak@example.com" })).toThrow(
            "Invalid"
        );
        expect(() => validateGoogleCommand({ action: "mail.get", id: "x", url: "http://localhost/private" })).toThrow(
            "Invalid"
        );
        expect(() =>
            validateGoogleCommand({
                action: "events.save",
                requestId: "9c5c979d-d4f4-432a-bd91-6a5564c9af39",
                summary: "Bad",
                start: "2026-11-20T12:00:00Z",
                end: "2026-11-20T11:00:00Z",
            })
        ).toThrow("end after");
    });
    it("builds UTF-8 RFC mail and preserves safe plain text rather than rendering HTML", () => {
        const raw = Buffer.from(googleRawMail(Send), "base64url").toString("utf8");
        expect(raw).toContain(`Message-ID: <${Send.requestId}@kronos.local>`);
        expect(raw).toContain(Buffer.from(Send.subject).toString("base64"));
        const normalized = normalizeGoogleMail({
            id: "1",
            internalDate: "1795200000000",
            snippet: "Plain snippet",
            payload: {
                mimeType: "text/html",
                body: { data: Buffer.from("<script>evil()</script>").toString("base64url") },
                headers: [{ name: "Subject", value: "Read" }],
            },
        });
        expect(normalized.body).toBe("Plain snippet");
        expect(normalized.subject).toBe("Read");
    });
    it("returns disconnected status without creating or exposing tokens", async () => {
        const h = harness();
        h.replace({ client: h.saved().client });
        expect(await h.service.command({ action: "status" })).toEqual({
            configured: true,
            connected: false,
            email: undefined,
        });
        await expect(h.service.command({ action: "mail.list" })).rejects.toThrow("Connect");
        expect(h.fetcher).not.toHaveBeenCalled();
    });
    it("reads normalized Gmail pages and sends the bearer token only to fixed Google APIs", async () => {
        const fetcher = vi.fn(
            async (url: string) =>
                new Response(
                    JSON.stringify(
                        url.includes("format=full")
                            ? {
                                  id: "m1",
                                  threadId: "t1",
                                  labelIds: ["INBOX"],
                                  payload: {
                                      mimeType: "text/plain",
                                      body: { data: Buffer.from("Message text").toString("base64url") },
                                  },
                              }
                            : { messages: [{ id: "m1" }], nextPageToken: "next" }
                    )
                )
        );
        const h = harness(fetcher);
        const page = await h.service.command({ action: "mail.list", query: "is:unread" });
        expect(page.messages[0].body).toBe("Message text");
        expect(page.nextPageToken).toBe("next");
        expect(JSON.stringify(page)).not.toContain("private-access");
        expect(fetcher.mock.calls[0][0]).toContain("q=is%3Aunread");
    });
    it("persists successful send receipts and does not resend repeated or changed requests", async () => {
        const h = harness();
        expect(await h.service.command(Send)).toEqual({ id: "sent1", threadId: "thread1" });
        expect(await h.service.command(Send)).toEqual({ id: "sent1", threadId: "thread1" });
        await expect(h.service.command({ ...Send, body: "Changed" })).rejects.toThrow("different content");
        expect(h.fetcher).toHaveBeenCalledTimes(1);
        expect(h.saved().sendReceipts[Send.requestId].state).toBe("sent");
    });
    it("does not retry uncertain delivery even after service restart", async () => {
        const h = harness(
            vi.fn(async () => {
                throw new Error("Connection lost");
            })
        );
        await expect(h.service.command(Send)).rejects.toThrow("Connection lost");
        expect(h.saved().sendReceipts[Send.requestId].state).toBe("unknown");
        await expect(h.service.command(Send)).rejects.toThrow("Delivery is uncertain");
        expect(h.fetcher).toHaveBeenCalledTimes(1);
        const restarted = harness();
        restarted.replace(h.saved());
        await expect(restarted.service.command(Send)).rejects.toThrow("Delivery is uncertain");
        expect(restarted.fetcher).not.toHaveBeenCalled();
    });
    it("refreshes expired tokens once for concurrent reads and normalizes Calendar events", async () => {
        const fetcher = vi.fn(
            async (url: string) =>
                new Response(
                    JSON.stringify(
                        url.includes("oauth2")
                            ? { access_token: "renewed", expires_in: 3600 }
                            : {
                                  items: [
                                      {
                                          id: "event1",
                                          summary: "Meeting",
                                          start: { dateTime: "2026-11-20T10:00:00Z" },
                                          end: { dateTime: "2026-11-20T11:00:00Z" },
                                      },
                                  ],
                              }
                    )
                )
        );
        const h = harness(fetcher);
        h.replace({ ...h.saved(), tokens: { ...h.saved().tokens, expiresAt: 1 } });
        const input = {
            action: "events.list" as const,
            timeMin: "2026-11-20T00:00:00Z",
            timeMax: "2026-11-21T00:00:00Z",
        };
        const [first] = await Promise.all([h.service.command(input), h.service.command(input)]);
        expect(fetcher.mock.calls.filter(([url]) => url.includes("oauth2"))).toHaveLength(1);
        expect(first.events[0]).toMatchObject({ id: "event1", allDay: false, summary: "Meeting" });
        expect(h.saved().tokens.accessToken).toBe("renewed");
    });
    it("writes and deletes Calendar events only at encoded fixed Google paths", async () => {
        const fetcher = vi.fn(async (_url: string, init?: RequestInit) =>
            init?.method === "DELETE"
                ? new Response(null, { status: 204 })
                : new Response(
                      JSON.stringify({
                          id: "event1",
                          summary: "Focus",
                          start: { date: "2026-11-20" },
                          end: { date: "2026-11-21" },
                      })
                  )
        );
        const h = harness(fetcher);
        const result = await h.service.command({
            action: "events.save",
            expectedEmail: "owner@example.com",
            requestId: "9c5c979d-d4f4-432a-bd91-6a5564c9af39",
            calendarId: "team@example.com",
            summary: "Focus",
            start: "2026-11-20",
            end: "2026-11-21",
            allDay: true,
        });
        expect(result.allDay).toBe(true);
        expect(fetcher.mock.calls[0][0]).toContain("team%40example.com/events?sendUpdates=none");
        expect(
            await h.service.command({ action: "events.delete", id: "event1", expectedEmail: "owner@example.com" })
        ).toEqual({ deleted: true });
    });
    it("rejects account mismatches and mutations without an explicit selected account before network access", async () => {
        const h = harness();
        await expect(h.service.command({ ...Send, expectedEmail: "other@example.com" })).rejects.toThrow(
            "selected Google account changed"
        );
        await expect(h.service.command({ action: "events.delete", id: "event1" })).rejects.toThrow(
            "Select the Google account"
        );
        await expect(
            h.service.command({ action: "mail.get", id: "m1", expectedEmail: "other@example.com" })
        ).rejects.toThrow("selected Google account changed");
        await expect(h.service.command({ action: "disconnect", expectedEmail: "other@example.com" })).rejects.toThrow(
            "selected Google account changed"
        );
        expect(h.saved().tokens).toBeDefined();
        expect(h.fetcher).not.toHaveBeenCalled();
    });
    it("retains successful and uncertain send history when the same account reconnects", async () => {
        const h = harness();
        const fetcher = vi.fn(
            async (url: string) =>
                new Response(
                    JSON.stringify(
                        url.includes("/profile")
                            ? { emailAddress: "owner@example.com" }
                            : { id: "sent1", threadId: "t1" }
                    )
                )
        );
        const service = new GoogleWorkspaceService({
            read: async () => structuredClone(h.saved()),
            write: async (value) => h.replace(value),
            configure: async () => undefined,
            authorize: async () => ({ accessToken: "new", refreshToken: "r", expiresAt: Date.now() + 3600000 }),
            fetch: fetcher as unknown as typeof fetch,
        });
        await service.command(Send);
        await service.command({ action: "disconnect" });
        await service.command({ action: "connect" });
        expect(await service.command(Send)).toEqual({ id: "sent1", threadId: "t1" });
        expect(fetcher.mock.calls.filter(([url]) => url.includes("messages/send"))).toHaveLength(1);
    });
    it("rejects a queued send admitted under A after disconnect and reconnect to B", async () => {
        const h = harness();
        let release: () => void;
        let started: () => void;
        const ready = new Promise<void>((resolve) => {
            started = resolve;
        });
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        const fetcher = vi.fn(async (url: string) => {
            if (url.includes("/profile")) return new Response(JSON.stringify({ emailAddress: "second@example.com" }));
            started();
            await gate;
            return new Response(JSON.stringify({ id: "sent1", threadId: "t1" }));
        });
        const service = new GoogleWorkspaceService({
            read: async () => structuredClone(h.saved()),
            write: async (value) => h.replace(value),
            configure: async () => undefined,
            authorize: async () => ({ accessToken: "b", refreshToken: "br", expiresAt: Date.now() + 3600000 }),
            fetch: fetcher as unknown as typeof fetch,
        });
        const first = service.command(Send).catch((error) => error);
        await ready;
        const second = service
            .command({ ...Send, requestId: "9c5c979d-d4f4-432a-bd91-6a5564c9af39" })
            .catch((error) => error);
        await service.command({ action: "disconnect" });
        await service.command({ action: "connect" });
        release();
        expect((await first).message).toContain("connection changed");
        expect((await second).message).toContain("connection changed");
        expect(fetcher.mock.calls.filter(([url]) => url.includes("messages/send"))).toHaveLength(1);
        expect(h.saved().email).toBe("second@example.com");
    });
    it("retries a calendar timeout after commit with the same explicit event ID and verifies existing content", async () => {
        let remote: any;
        let inserts = 0;
        const fetcher = vi.fn(async (_url: string, init?: RequestInit) => {
            if (init.method === "POST") {
                if (!remote) {
                    inserts++;
                    remote = JSON.parse(String(init.body));
                    throw new Error("Network timed out after commit");
                }
                return new Response("{}", { status: 409 });
            }
            return new Response(JSON.stringify(remote));
        });
        const h = harness(fetcher);
        const command = {
            action: "events.save" as const,
            expectedEmail: "owner@example.com",
            requestId: "9c5c979d-d4f4-432a-bd91-6a5564c9af39",
            summary: "Focus",
            start: "2026-11-20T10:00:00Z",
            end: "2026-11-20T11:00:00Z",
        };
        await expect(h.service.command(command)).rejects.toThrow("after commit");
        const retried = await h.service.command(command);
        expect(inserts).toBe(1);
        expect(retried.id).toBe(command.requestId.replace(/-/g, ""));
        await expect(h.service.command({ ...command, summary: "Different content" })).rejects.toThrow(
            "different or changed event"
        );
        remote.summary = "Manually edited in Google";
        await expect(h.service.command(command)).rejects.toThrow("different or changed event");
    });
});

it("refreshes hosted Google grants through the managed callback instead of sending a web client to Google", async () => {
    let saved: GoogleStoredAccount = {
        client: { clientId: "kronos-onboarding", authMode: "kronos" },
        email: "owner@example.com",
        tokens: {
            accessToken: "old-provider-access",
            refreshToken: "provider-refresh",
            expiresAt: 1,
            kronosUserId: "owner",
        },
    };
    const refreshManagedTokens = vi.fn(async (previous) => ({
        ...previous,
        accessToken: "new-provider-access",
        expiresAt: Date.now() + 3600000,
    }));
    const fetcher = vi.fn(async (_url: string, _options?: RequestInit) => Response.json({ items: [] }));
    const service = new GoogleWorkspaceService({
        read: async () => saved,
        write: async (value) => {
            saved = value;
        },
        configure: async () => undefined,
        authorize: async () => saved.tokens,
        refreshManagedTokens,
        fetch: fetcher,
    });
    await service.command({ action: "calendar.list", expectedEmail: "owner@example.com" });
    expect(refreshManagedTokens).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toContain("/calendar/v3/");
    expect((fetcher.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe(
        "Bearer new-provider-access"
    );
    expect(saved.tokens.accessToken).toBe("new-provider-access");
});

it("clears an expired hosted grant after refresh failure so subsequent requests cannot loop on stale credentials", async () => {
    let saved: GoogleStoredAccount = {
        client: { clientId: "kronos-onboarding", authMode: "kronos" },
        email: "owner@example.com",
        tokens: { accessToken: "expired-google", refreshToken: "fixture-refresh", expiresAt: 1 },
    };
    const refreshManagedTokens = vi.fn(async () => {
        throw new Error("Reconnect Google");
    });
    const fetcher = vi.fn();
    const service = new GoogleWorkspaceService({
        read: async () => saved,
        write: async (value) => {
            saved = value;
        },
        configure: async () => undefined,
        authorize: async () => saved.tokens,
        refreshManagedTokens,
        fetch: fetcher,
    });
    await expect(service.command({ action: "calendar.list", expectedEmail: "owner@example.com" })).rejects.toThrow(
        "Reconnect Google"
    );
    expect((await service.command({ action: "status" })).connected).toBe(false);
    expect(saved.tokens).toBeUndefined();
    expect(fetcher).not.toHaveBeenCalled();
    await expect(service.command({ action: "calendar.list" })).rejects.toThrow("Connect your Google account");
    expect(refreshManagedTokens).toHaveBeenCalledTimes(1);
});

it("explains disabled Google APIs without exposing the provider response", async () => {
    const h = harness(
        vi.fn(async () =>
            Response.json(
                {
                    error: {
                        message: "private-access owner@example.com",
                        errors: [{ reason: "accessNotConfigured" }],
                        details: [
                            {
                                reason: "SERVICE_DISABLED",
                                metadata: { service: "calendar-json.googleapis.com", consumer: "projects/123456789" },
                            },
                        ],
                    },
                },
                { status: 403 }
            )
        )
    );
    await expect(h.service.command({ action: "calendar.list" })).rejects.toThrow(
        "Google Calendar API is disabled in Google Cloud project 123456789. Enable it in Google Cloud Console, wait a few minutes, then try again."
    );
});

it("distinguishes insufficient Google scopes from quota errors", async () => {
    for (const [reason, message] of [
        [
            "insufficientPermissions",
            "Reconnect Google from Settings → Connections and approve the requested Gmail and Calendar permissions.",
        ],
        ["rateLimitExceeded", "Google request limit reached. Wait a few minutes, then try again."],
    ]) {
        const h = harness(vi.fn(async () => Response.json({ error: { errors: [{ reason }] } }, { status: 403 })));
        await expect(h.service.command({ action: "calendar.list" })).rejects.toThrow(message);
    }
});

it("handles non-JSON Google rejections without replacing them with parsing errors", async () => {
    const h = harness(vi.fn(async () => new Response("private-access", { status: 403 })));
    await expect(h.service.command({ action: "calendar.list" })).rejects.toThrow("Google denied this request (403)");
});
