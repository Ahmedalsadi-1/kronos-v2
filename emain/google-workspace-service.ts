// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { fromHtmlIsomorphic } from "hast-util-from-html-isomorphic";
import { toText } from "hast-util-to-text";
import { createHash } from "node:crypto";
import { z } from "zod";
import type {
    GoogleCalendarEvent,
    GoogleMailMessage,
    GoogleWorkspaceCommand,
    GoogleWorkspaceResult,
    GoogleWorkspaceStatus,
} from "../frontend/types/google-workspace";

export type GoogleOAuthClient = { clientId: string; clientSecret?: string; authMode?: "kronos" };
export type GoogleTokens = {
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
    scope?: string;
    kronosUserId?: string;
    authOrigin?: string;
    kronosRefreshToken?: string;
};
export type GoogleStoredAccount = {
    client: GoogleOAuthClient;
    tokens?: GoogleTokens;
    email?: string;
    sendReceipts?: Record<
        string,
        { fingerprint: string; state: "sending" | "sent" | "unknown"; result?: { id: string; threadId: string } }
    >;
    receiptHistory?: Record<string, GoogleStoredAccount["sendReceipts"]>;
};
export type GoogleWorkspaceDependencies = {
    read: () => Promise<GoogleStoredAccount | undefined>;
    write: (account: GoogleStoredAccount) => Promise<void>;
    configure: () => Promise<GoogleOAuthClient | undefined>;
    authorize: (client: GoogleOAuthClient) => Promise<GoogleTokens>;
    refreshManagedTokens?: (tokens: GoogleTokens) => Promise<GoogleTokens>;
    fetch: typeof fetch;
    now?: () => number;
    onStatusChanged?: (status: GoogleWorkspaceStatus) => void;
};

const Id = z
    .string()
    .min(1)
    .max(1024)
    .regex(/^[^\r\n\u0000]+$/);
const Header = z
    .string()
    .max(4096)
    .regex(/^[^\r\n\u0000]*$/);
const DateTime = z
    .string()
    .max(64)
    .refine((value) => Number.isFinite(Date.parse(value)), "Invalid date/time");
const ExpectedEmail = z.string().trim().email().max(320).optional();
const CommandSchema = z.discriminatedUnion("action", [
    z.object({ action: z.literal("status") }).strict(),
    z.object({ action: z.literal("configure") }).strict(),
    z.object({ action: z.literal("connect") }).strict(),
    z.object({ action: z.literal("disconnect"), expectedEmail: ExpectedEmail }).strict(),
    z.object({ action: z.literal("calendar.list"), expectedEmail: ExpectedEmail }).strict(),
    z
        .object({
            action: z.literal("mail.list"),
            expectedEmail: ExpectedEmail,
            query: z.string().max(500).optional(),
            pageToken: Id.optional(),
        })
        .strict(),
    z.object({ action: z.literal("mail.get"), expectedEmail: ExpectedEmail, id: Id }).strict(),
    z
        .object({
            action: z.literal("mail.send"),
            expectedEmail: ExpectedEmail,
            requestId: z.string().uuid(),
            to: Header.min(3),
            subject: Header,
            body: z.string().max(1024 * 1024),
            cc: Header.optional(),
            bcc: Header.optional(),
            replyToMessageId: Header.optional(),
            threadId: Id.optional(),
        })
        .strict(),
    z
        .object({
            action: z.literal("mail.modify"),
            expectedEmail: ExpectedEmail,
            id: Id,
            addLabelIds: z.array(Id).max(30).optional(),
            removeLabelIds: z.array(Id).max(30).optional(),
        })
        .strict(),
    z
        .object({
            action: z.literal("events.list"),
            expectedEmail: ExpectedEmail,
            calendarId: Id.optional(),
            timeMin: DateTime,
            timeMax: DateTime,
            pageToken: Id.optional(),
        })
        .strict(),
    z
        .object({
            action: z.literal("events.save"),
            expectedEmail: ExpectedEmail,
            requestId: z.string().uuid().optional(),
            calendarId: Id.optional(),
            id: Id.optional(),
            summary: z.string().min(1).max(1000),
            start: DateTime,
            end: DateTime,
            allDay: z.boolean().optional(),
            description: z.string().max(50000).optional(),
            location: z.string().max(2000).optional(),
            timeZone: z.string().max(100).optional(),
        })
        .strict(),
    z
        .object({ action: z.literal("events.delete"), expectedEmail: ExpectedEmail, calendarId: Id.optional(), id: Id })
        .strict(),
]);

export function validateGoogleCommand(input: unknown): GoogleWorkspaceCommand {
    const parsed = CommandSchema.safeParse(input);
    if (!parsed.success) throw new Error("Invalid Google workspace command.");
    const command = parsed.data as GoogleWorkspaceCommand;
    if (command.action === "events.list" && Date.parse(command.timeMin) >= Date.parse(command.timeMax))
        throw new Error("Calendar range must end after it starts.");
    if (command.action === "events.save") {
        if (!command.id && !command.requestId)
            throw new Error("A stable request ID is required to create a Google Calendar event.");
        if (Date.parse(command.start) >= Date.parse(command.end)) throw new Error("Event must end after it starts.");
        if (command.allDay && ![command.start, command.end].every((value) => /^\d{4}-\d{2}-\d{2}$/.test(value)))
            throw new Error("All-day events require calendar dates.");
        if (command.timeZone) {
            try {
                new Intl.DateTimeFormat("en", { timeZone: command.timeZone });
            } catch {
                throw new Error("Invalid event time zone.");
            }
        }
    }
    return command;
}

export function parseGoogleClient(input: unknown): GoogleOAuthClient {
    const parsed = z
        .object({
            installed: z.object({
                client_id: z.string().regex(/^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$/),
                client_secret: z.string().min(1).max(1000).optional(),
            }),
        })
        .safeParse(input);
    if (!parsed.success) throw new Error("Choose a Google OAuth client JSON created for a Desktop app.");
    return { clientId: parsed.data.installed.client_id, clientSecret: parsed.data.installed.client_secret };
}

export function googleRawMail(command: Extract<GoogleWorkspaceCommand, { action: "mail.send" }>): string {
    validateGoogleCommand(command);
    if (!command.to.includes("@")) throw new Error("Enter an email recipient.");
    const headers = [
        `To: ${command.to}`,
        ...(command.cc ? [`Cc: ${command.cc}`] : []),
        ...(command.bcc ? [`Bcc: ${command.bcc}`] : []),
        `Message-ID: <${command.requestId}@kronos.local>`,
        `Subject: =?UTF-8?B?${Buffer.from(command.subject).toString("base64")}?=`,
        "MIME-Version: 1.0",
        'Content-Type: text/plain; charset="UTF-8"',
        "Content-Transfer-Encoding: base64",
    ];
    if (command.replyToMessageId)
        headers.push(`In-Reply-To: ${command.replyToMessageId}`, `References: ${command.replyToMessageId}`);
    const body =
        Buffer.from(command.body)
            .toString("base64")
            .match(/.{1,76}/g)
            ?.join("\r\n") || "";
    return Buffer.from(`${headers.join("\r\n")}\r\n\r\n${body}`).toString("base64url");
}

export function normalizeGoogleMail(message: any): GoogleMailMessage {
    const header = (name: string) =>
        message.payload?.headers?.find((value: any) => String(value.name).toLowerCase() === name)?.value || "";
    const bodyPart = (part: any, mime: string): string => {
        if (part?.mimeType === mime && part.body?.data)
            return Buffer.from(part.body.data, "base64url").toString("utf8");
        return (part?.parts || [])
            .map((child: any) => bodyPart(child, mime))
            .filter(Boolean)
            .join("\n");
    };
    const plain = bodyPart(message.payload, "text/plain");
    const html = plain ? "" : bodyPart(message.payload, "text/html");
    const htmlText = html ? toText(fromHtmlIsomorphic(html, { fragment: true })) : "";
    const timestamp = Number(message.internalDate);
    return {
        id: String(message.id),
        threadId: String(message.threadId || message.id),
        from: header("from"),
        to: header("to"),
        cc: header("cc"),
        subject: header("subject") || "(No subject)",
        body: plain || htmlText || String(message.snippet || ""),
        date:
            Number.isFinite(timestamp) && timestamp > 0 ? new Date(timestamp).toISOString() : new Date().toISOString(),
        labelIds: Array.isArray(message.labelIds)
            ? message.labelIds.filter((value: unknown) => typeof value === "string")
            : [],
        messageId: header("message-id") || undefined,
    };
}

export function normalizeGoogleEvent(event: any, calendarTimeZone?: string): GoogleCalendarEvent {
    return {
        id: String(event.id),
        summary: String(event.summary || "(Untitled event)"),
        start: event.start?.dateTime || event.start?.date || "",
        end: event.end?.dateTime || event.end?.date || "",
        allDay: Boolean(event.start?.date),
        description: event.description || "",
        location: event.location || "",
        timeZone: event.start?.timeZone || calendarTimeZone,
        htmlLink:
            typeof event.htmlLink === "string" && event.htmlLink.startsWith("https://calendar.google.com/")
                ? event.htmlLink
                : undefined,
        status: event.status,
    };
}

type GoogleApiBinding = { generation: number; expectedEmail?: string; email?: string };

function googleApiFailure(status: number, path: string, body: any): string {
    const error = body?.error;
    const reasons = new Set<string>();
    if (Array.isArray(error?.errors)) {
        for (const item of error.errors) if (typeof item?.reason === "string") reasons.add(item.reason);
    }
    const details = Array.isArray(error?.details) ? error.details : [];
    for (const item of details) if (typeof item?.reason === "string") reasons.add(item.reason);
    if (status === 403 && (reasons.has("SERVICE_DISABLED") || reasons.has("accessNotConfigured"))) {
        const service = new URL(path).hostname === "gmail.googleapis.com" ? "Gmail API" : "Google Calendar API";
        const consumer = details.find((item: any) => item?.reason === "SERVICE_DISABLED")?.metadata?.consumer;
        const project = typeof consumer === "string" ? /^projects\/(\d{1,30})$/.exec(consumer)?.[1] : undefined;
        return `${service} is disabled in ${project ? `Google Cloud project ${project}` : "the app's Google Cloud project"}. Enable it in Google Cloud Console, wait a few minutes, then try again.`;
    }
    if (status === 403 && (reasons.has("ACCESS_TOKEN_SCOPE_INSUFFICIENT") || reasons.has("insufficientPermissions"))) {
        return "Reconnect Google from Settings → Connections and approve the requested Gmail and Calendar permissions.";
    }
    if (
        status === 429 ||
        (status === 403 &&
            ["rateLimitExceeded", "userRateLimitExceeded", "quotaExceeded", "RESOURCE_EXHAUSTED"].some((reason) =>
                reasons.has(reason)
            ))
    ) {
        return "Google request limit reached. Wait a few minutes, then try again.";
    }
    if (status === 403) {
        return "Google denied this request (403). Check that this account can access the selected mailbox or calendar and that your Google Workspace administrator allows KronOS.";
    }
    return `Google request failed (${status}). Try again later.`;
}

class GoogleApiError extends Error {
    constructor(
        public status: number,
        message: string
    ) {
        super(message);
    }
}

export class GoogleWorkspaceService {
    private refresh: Promise<GoogleStoredAccount>;
    private auth: Promise<GoogleWorkspaceStatus>;
    private sendQueue = Promise.resolve();
    private storageQueue = Promise.resolve();
    private generation = 0;
    private now: () => number;
    constructor(private deps: GoogleWorkspaceDependencies) {
        this.now = deps.now || Date.now;
    }
    private async account() {
        await this.storageQueue;
        return this.deps.read();
    }
    private update(change: (current: GoogleStoredAccount) => GoogleStoredAccount, generation = this.generation) {
        const operation = this.storageQueue
            .catch(() => {})
            .then(async () => {
                if (generation !== this.generation)
                    throw new Error("Google connection changed. Try the operation again.");
                const previous = await this.deps.read();
                const next = change(previous);
                await this.deps.write(next);
                if (JSON.stringify(this.status(previous)) !== JSON.stringify(this.status(next))) {
                    try {
                        this.deps.onStatusChanged?.(this.status(next));
                    } catch {}
                }
                return next;
            });
        this.storageQueue = operation.then(
            () => {},
            () => {}
        );
        return operation;
    }
    private status(account?: GoogleStoredAccount): GoogleWorkspaceStatus {
        return {
            configured: Boolean(account?.client),
            connected: Boolean(
                account?.email &&
                (account?.tokens?.refreshToken || (account?.tokens && account.tokens.expiresAt > this.now()))
            ),
            email: account?.tokens ? account.email : undefined,
        };
    }
    private clearTokens(account: GoogleStoredAccount, client = account.client): GoogleStoredAccount {
        const history = { ...account.receiptHistory };
        if (account.email && account.sendReceipts) history[account.email.toLowerCase()] = account.sendReceipts;
        return { client, receiptHistory: history };
    }
    private async token(account: GoogleStoredAccount): Promise<GoogleStoredAccount> {
        if (account.tokens?.accessToken && account.tokens.expiresAt > this.now() + 60000) return account;
        if (!account.tokens?.refreshToken) throw new Error("Connect your Google account first.");
        if (this.refresh) return this.refresh;
        const generation = this.generation;
        this.refresh = (async () => {
            if (account.client.authMode === "kronos") {
                if (!this.deps.refreshManagedTokens)
                    throw new Error("Google access expired. Reconnect Google from Connections.");
                try {
                    const refreshed = await this.deps.refreshManagedTokens(account.tokens);
                    return await this.update((latest) => {
                        if (!latest?.tokens) throw new Error("Google connection changed during refresh.");
                        return { ...latest, tokens: refreshed };
                    }, generation);
                } catch (error) {
                    await this.update((latest) => this.clearTokens(latest), generation).catch(() => {});
                    throw error;
                }
            }
            const response = await this.deps.fetch("https://oauth2.googleapis.com/token", {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({
                    grant_type: "refresh_token",
                    client_id: account.client.clientId,
                    ...(account.client.clientSecret ? { client_secret: account.client.clientSecret } : {}),
                    refresh_token: account.tokens.refreshToken,
                }),
                signal: AbortSignal.timeout(30000),
                redirect: "error",
            });
            if (!response.ok) throw new Error("Google authorization expired. Reconnect your account.");
            const body = await response.json();
            if (typeof body.access_token !== "string") throw new Error("Google did not return an access token.");
            const next = await this.update((latest) => {
                if (!latest?.tokens) throw new Error("Google connection changed during refresh.");
                return {
                    ...latest,
                    tokens: {
                        ...latest.tokens,
                        accessToken: body.access_token,
                        expiresAt: this.now() + Number(body.expires_in || 3600) * 1000,
                    },
                };
            }, generation);
            return next;
        })();
        try {
            return await this.refresh;
        } finally {
            this.refresh = undefined;
        }
    }
    private async send(command: Extract<GoogleWorkspaceCommand, { action: "mail.send" }>, binding: GoogleApiBinding) {
        const generation = binding.generation;
        const raw = googleRawMail(command);
        const fingerprint = createHash("sha256")
            .update(raw)
            .update(command.threadId || "")
            .digest("hex");
        const operation = this.sendQueue
            .catch(() => {})
            .then(async () => {
                let account = await this.boundAccount(binding);
                if (!account?.tokens) throw new Error("Connect your Google account first.");
                const previous = account.sendReceipts?.[command.requestId];
                if (previous) {
                    if (previous.fingerprint !== fingerprint)
                        throw new Error("This send request was already used for different content.");
                    if (previous.state === "sent") return previous.result;
                    throw new Error("Delivery is uncertain. Check Gmail Sent before creating another send request.");
                }
                const receipts = {
                    ...account.sendReceipts,
                    [command.requestId]: { fingerprint, state: "sending" as const },
                };
                if (Object.keys(receipts).length > 2000)
                    throw new Error(
                        "Google send receipt history is full. Review the stored account history before sending more messages."
                    );
                await this.update(
                    (latest) => ({
                        ...latest,
                        sendReceipts: { ...latest.sendReceipts, [command.requestId]: receipts[command.requestId] },
                    }),
                    generation
                );
                try {
                    const sent = await this.api(
                        "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                        {
                            method: "POST",
                            body: JSON.stringify({ raw, ...(command.threadId ? { threadId: command.threadId } : {}) }),
                        },
                        binding
                    );
                    const result = { id: String(sent.id), threadId: String(sent.threadId) };
                    account = await this.account();
                    if (generation !== this.generation || !account?.tokens)
                        throw new Error("Google connection changed after sending. Check Gmail Sent.");
                    await this.update(
                        (latest) => ({
                            ...latest,
                            sendReceipts: {
                                ...latest.sendReceipts,
                                [command.requestId]: { fingerprint, state: "sent", result },
                            },
                        }),
                        generation
                    );
                    return result;
                } catch (error) {
                    account = await this.account();
                    if (generation === this.generation && account?.tokens)
                        await this.update(
                            (latest) => ({
                                ...latest,
                                sendReceipts: {
                                    ...latest.sendReceipts,
                                    [command.requestId]: { fingerprint, state: "unknown" },
                                },
                            }),
                            generation
                        ).catch(() => {});
                    throw error;
                }
            });
        this.sendQueue = operation.then(
            () => {},
            () => {}
        );
        return operation;
    }
    private async boundAccount(binding: GoogleApiBinding) {
        if (binding.generation !== this.generation) throw new Error("Google connection changed before the request.");
        const account = await this.account();
        if (binding.generation !== this.generation) throw new Error("Google connection changed before the request.");
        const expected = binding.expectedEmail || binding.email;
        if (expected && account?.email?.toLowerCase() !== expected.toLowerCase())
            throw new Error("The selected Google account changed. Reopen this view before continuing.");
        if (account?.email && !binding.email) binding.email = account.email;
        return account;
    }
    private async api(path: string, init: RequestInit = {}, binding: GoogleApiBinding) {
        const generation = binding.generation;
        let account = await this.boundAccount(binding);
        if (!account?.tokens) throw new Error("Connect your Google account first.");
        account = await this.token(account);
        await this.boundAccount(binding);
        if (generation !== this.generation) throw new Error("Google connection changed before the request.");
        const response = await this.deps.fetch(path, {
            ...init,
            headers: { Authorization: `Bearer ${account.tokens.accessToken}`, "Content-Type": "application/json" },
            signal: AbortSignal.timeout(30000),
            redirect: "error",
        });
        await this.boundAccount(binding);
        if (!response.ok) {
            if (response.status === 401) throw new Error("Google authorization expired. Reconnect your account.");
            // Only known reason codes and a numeric project ID may cross the IPC boundary.
            const failure = await response.json().catch(() => undefined);
            throw new GoogleApiError(response.status, googleApiFailure(response.status, path, failure));
        }
        return response.status === 204 ? undefined : response.json();
    }
    async command<C extends GoogleWorkspaceCommand>(input: C): Promise<GoogleWorkspaceResult<C>> {
        const admittedGeneration = this.generation;
        const command = validateGoogleCommand(input);
        const binding: GoogleApiBinding = {
            generation: admittedGeneration,
            expectedEmail: "expectedEmail" in command ? command.expectedEmail : undefined,
        };
        if (
            ["mail.send", "mail.modify", "events.save", "events.delete"].includes(command.action) &&
            !binding.expectedEmail
        )
            throw new Error("Select the Google account explicitly before changing remote data.");
        const api = (path: string, init: RequestInit = {}) => this.api(path, init, binding);
        let result: unknown;
        switch (command.action) {
            case "status":
                result = this.status(await this.account());
                break;
            case "configure": {
                const client = await this.deps.configure();
                if (client) {
                    if (admittedGeneration !== this.generation)
                        throw new Error("Google connection changed while choosing the OAuth client.");
                    this.generation++;
                    this.auth = undefined;
                    await this.update((latest) => (latest ? this.clearTokens(latest, client) : { client }));
                }
                result = this.status(await this.account());
                break;
            }
            case "disconnect": {
                if (command.expectedEmail) await this.boundAccount(binding);
                this.generation++;
                this.auth = undefined;
                const account = await this.account();
                if (account) await this.update((latest) => this.clearTokens(latest));
                result = this.status(await this.account());
                break;
            }
            case "connect": {
                if (!this.auth)
                    this.auth = (async () => {
                        const generation = ++this.generation;
                        binding.generation = generation;
                        const account = await this.account();
                        if (!account?.client) throw new Error("Import your Google Desktop OAuth client JSON first.");
                        await this.update((latest) => this.clearTokens(latest), generation);
                        const tokens = await this.deps.authorize(account.client);
                        if (generation !== this.generation)
                            throw new Error("Google connection changed during sign-in.");
                        await this.update(
                            (latest) => ({
                                ...latest,
                                ...(tokens.kronosUserId && tokens.authOrigin
                                    ? { client: { clientId: "kronos-onboarding", authMode: "kronos" as const } }
                                    : {}),
                                tokens,
                            }),
                            generation
                        );
                        const profile = await api("https://gmail.googleapis.com/gmail/v1/users/me/profile");
                        if (typeof profile.emailAddress !== "string" || !profile.emailAddress.includes("@"))
                            throw new Error("Google did not return an account email address.");
                        const next = await this.update(
                            (latest) => ({
                                ...latest,
                                email: String(profile.emailAddress),
                                sendReceipts: latest.receiptHistory?.[profile.emailAddress.toLowerCase()] || {},
                            }),
                            generation
                        );
                        if (generation !== this.generation)
                            throw new Error("Google connection changed during sign-in.");
                        return this.status(next);
                    })();
                const pending = this.auth;
                try {
                    result = await pending;
                } finally {
                    if (this.auth === pending) this.auth = undefined;
                }
                break;
            }
            case "mail.list": {
                const query = new URLSearchParams({ maxResults: "30", q: command.query || "in:inbox" });
                if (command.pageToken) query.set("pageToken", command.pageToken);
                const list = await api(`https://gmail.googleapis.com/gmail/v1/users/me/messages?${query}`);
                const messages: GoogleMailMessage[] = [];
                const ids = Array.isArray(list.messages) ? list.messages.slice(0, 30) : [];
                for (let offset = 0; offset < ids.length; offset += 5)
                    messages.push(
                        ...(await Promise.all(
                            ids
                                .slice(offset, offset + 5)
                                .map(async (item: any) =>
                                    normalizeGoogleMail(
                                        await api(
                                            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(String(item.id))}?format=full`
                                        )
                                    )
                                )
                        ))
                    );
                result = { messages, nextPageToken: list.nextPageToken };
                break;
            }
            case "mail.get":
                result = normalizeGoogleMail(
                    await api(
                        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(command.id)}?format=full`
                    )
                );
                break;
            case "mail.send":
                result = await this.send(command, binding);
                break;
            case "mail.modify":
                await api(
                    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(command.id)}/modify`,
                    {
                        method: "POST",
                        body: JSON.stringify({
                            addLabelIds: command.addLabelIds || [],
                            removeLabelIds: command.removeLabelIds || [],
                        }),
                    }
                );
                result = normalizeGoogleMail(
                    await api(
                        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(command.id)}?format=full`
                    )
                );
                break;
            case "calendar.list": {
                const list = await api("https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=250");
                result = {
                    calendars: (list.items || []).map((calendar: any) => ({
                        id: String(calendar.id),
                        summary: String(calendar.summary || calendar.id),
                        timeZone: calendar.timeZone,
                        primary: calendar.primary,
                        accessRole: calendar.accessRole,
                    })),
                    nextPageToken: list.nextPageToken,
                };
                break;
            }
            case "events.list": {
                const query = new URLSearchParams({
                    timeMin: new Date(command.timeMin).toISOString(),
                    timeMax: new Date(command.timeMax).toISOString(),
                    singleEvents: "true",
                    orderBy: "startTime",
                    maxResults: "250",
                });
                if (command.pageToken) query.set("pageToken", command.pageToken);
                const list = await api(
                    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(command.calendarId || "primary")}/events?${query}`
                );
                result = {
                    events: (list.items || []).map((event: any) => normalizeGoogleEvent(event, list.timeZone)),
                    nextPageToken: list.nextPageToken,
                };
                break;
            }
            case "events.save": {
                const date = (value: string) =>
                    command.allDay
                        ? { date: value }
                        : {
                              dateTime: new Date(value).toISOString(),
                              ...(command.timeZone ? { timeZone: command.timeZone } : {}),
                          };
                const body = {
                    summary: command.summary,
                    description: command.description || "",
                    location: command.location || "",
                    start: date(command.start),
                    end: date(command.end),
                };
                const fingerprint = createHash("sha256").update(JSON.stringify(body)).digest("hex");
                const eventId = command.id || command.requestId.replace(/-/g, "").toLowerCase();
                const base = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(command.calendarId || "primary")}/events`;
                try {
                    result = normalizeGoogleEvent(
                        await api(`${base}${command.id ? `/${encodeURIComponent(command.id)}` : ""}?sendUpdates=none`, {
                            method: command.id ? "PATCH" : "POST",
                            body: JSON.stringify({
                                ...body,
                                ...(!command.id
                                    ? {
                                          id: eventId,
                                          extendedProperties: { private: { kronosRequestFingerprint: fingerprint } },
                                      }
                                    : {}),
                            }),
                        })
                    );
                } catch (error) {
                    if (command.id || !(error instanceof GoogleApiError) || error.status !== 409) throw error;
                    const existing = await api(`${base}/${encodeURIComponent(eventId)}`);
                    const event = normalizeGoogleEvent(existing);
                    const equalTime = (actual: string, expected: string) =>
                        command.allDay ? actual === expected : Date.parse(actual) === Date.parse(expected);
                    if (
                        existing.extendedProperties?.private?.kronosRequestFingerprint !== fingerprint ||
                        event.summary !== command.summary ||
                        event.description !== (command.description || "") ||
                        event.location !== (command.location || "") ||
                        event.allDay !== Boolean(command.allDay) ||
                        !equalTime(event.start, command.start) ||
                        !equalTime(event.end, command.end)
                    ) {
                        throw new Error(
                            "This calendar request ID already belongs to a different or changed event. Review the existing event before continuing."
                        );
                    }
                    result = event;
                }
                break;
            }
            case "events.delete":
                await api(
                    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(command.calendarId || "primary")}/events/${encodeURIComponent(command.id)}?sendUpdates=none`,
                    { method: "DELETE" }
                );
                result = { deleted: true };
                break;
        }
        return result as GoogleWorkspaceResult<C>;
    }
}
