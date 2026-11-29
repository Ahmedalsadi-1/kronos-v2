// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MailSection } from "./mail";
import type { MailMessage } from "./mail-model";
import { MailArrivalTracker } from "./mail-notification-model";
import {
    MailPreferencesStorageKey,
    mailDraftAccountMatches,
    makePreferredMailDraft,
    normalizeMailPreferences,
    readMailPreferences,
    saveMailPreferences,
} from "./mail-preferences";
import { MailPreferencesSettings } from "./mail-preferences-settings";
import { getWorkCollectionStore } from "./workbench-store";

const { command, connection, notify } = vi.hoisted(() => ({
    command: vi.fn(),
    notify: vi.fn(async () => false),
    connection: { changed: undefined as (status: any) => void },
}));
vi.mock("./google-workspace", () => ({
    GoogleConnection: ({ onChange }) => {
        useEffect(() => {
            connection.changed = onChange;
            onChange?.({ configured: true, connected: true, email: "owner@example.com" });
        }, [onChange]);
        return <div aria-label="Existing Google connection">Live Google account controls</div>;
    },
    googleWorkspace: command,
}));
vi.mock("@hermes/lib/workspace-notifications", () => ({ deliverWorkspaceNotification: notify }));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let scope: string;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    window.localStorage.removeItem(MailPreferencesStorageKey);
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    scope = `mail-preferences-${crypto.randomUUID()}`;
    command.mockReset();
    notify.mockClear();
    command.mockImplementation(async (request) => (request.action === "mail.list" ? { messages: [] } : { id: "sent" }));
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.restoreAllMocks();
});
function click(label: string) {
    const button = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (item) => item.textContent?.trim() === label || item.getAttribute("aria-label") === label
    );
    if (!button) throw new Error(`Missing button ${label}`);
    button.click();
}
function message(patch: Partial<MailMessage> = {}): MailMessage {
    return {
        id: "first",
        createdAt: "2026-11-20T10:00:00Z",
        updatedAt: "2026-11-20T10:00:00Z",
        subject: "Project",
        from: "Ada",
        to: "Me",
        cc: "",
        body: "A real message snippet",
        date: "2026-11-20T10:00:00Z",
        folder: "inbox",
        unread: true,
        starred: false,
        ...patch,
    };
}

describe("mail preference behavior", () => {
    it("normalizes corrupt stored values and adds a signature once before quoted reply text", () => {
        expect(readMailPreferences("invalid")).toEqual({ rowStyle: "minimalist", signature: "" });
        expect(normalizeMailPreferences({ rowStyle: "bad", signature: 9 })).toEqual({
            rowStyle: "minimalist",
            signature: "",
        });
        const prefs = { rowStyle: "classic" as const, signature: "Regards,\nAda" };
        expect(makePreferredMailDraft(prefs).body).toBe("\n\n-- \nRegards,\nAda");
        const reply = makePreferredMailDraft(prefs, message());
        expect(reply.body.indexOf("Regards,")).toBeLessThan(reply.body.indexOf("> A real message"));
        expect(mailDraftAccountMatches(message({ googleAccount: "owner@example.com" }), "other@example.com")).toBe(
            false
        );
        expect(mailDraftAccountMatches(message({ googleAccount: "OWNER@example.com" }), "owner@example.com")).toBe(
            true
        );
    });

    it("saves the settings row choice and updates the actual inbox immediately", async () => {
        getWorkCollectionStore<MailMessage>("mail", scope).upsert(message());
        await act(async () =>
            root.render(
                <>
                    <MailPreferencesSettings />
                    <MailSection scope={scope} />
                </>
            )
        );
        expect(host.querySelector('[aria-label="Existing Google connection"]')).not.toBeNull();
        expect(host.querySelector(".kw-mail-snippet")).toBeNull();
        await act(async () => {
            const choice = host.querySelector<HTMLSelectElement>('[aria-label="Inbox row style"]');
            choice.value = "classic";
            choice.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect(readMailPreferences(window.localStorage.getItem(MailPreferencesStorageKey)).rowStyle).toBe("classic");
        expect(host.querySelector(".kw-mail-snippet")?.textContent).toBe("A real message snippet");
        expect(host.querySelector(".kronos-workbench-mail")?.getAttribute("data-row-style")).toBe("classic");
    });

    it("saves signature edits through native settings and previews them as plain text", async () => {
        await act(async () => root.render(<MailPreferencesSettings />));
        await act(async () => {
            const textarea = host.querySelector<HTMLTextAreaElement>('[aria-label="Default signature"]');
            Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set.call(
                textarea,
                "Regards,\n<script>not HTML</script>"
            );
            textarea.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await act(async () => click("Save signature"));
        expect(readMailPreferences(window.localStorage.getItem(MailPreferencesStorageKey)).signature).toBe(
            "Regards,\n<script>not HTML</script>"
        );
        await act(async () => click("Preview signature"));
        expect(host.querySelector('[aria-label="Signature preview"]')?.textContent).toContain(
            "<script>not HTML</script>"
        );
        expect(host.querySelector('[aria-label="Signature preview"] script')).toBeNull();
    });

    it("preserves an existing draft and account binding when signature preferences change", async () => {
        saveMailPreferences({ rowStyle: "minimalist", signature: "Old signature" });
        await act(async () => root.render(<MailSection scope={scope} />));
        await act(async () => click("Compose"));
        const store = getWorkCollectionStore<MailMessage>("mail", scope);
        const draft = store.snapshot().records[0];
        expect(draft.body).toContain("Old signature");
        await act(async () => store.upsert({ ...draft, body: "User-edited body", googleAccount: "first@example.com" }));
        await act(async () => saveMailPreferences({ rowStyle: "classic", signature: "New signature" }));
        expect(store.snapshot().records[0]).toMatchObject({
            body: "User-edited body",
            googleAccount: "first@example.com",
        });
        await act(async () => click("Compose"));
        const next = store.snapshot().records.find((record) => record.id !== draft.id);
        expect(next.body).toContain("New signature");
    });

    it("retains the saved style and reports storage failure instead of claiming success", async () => {
        await act(async () => root.render(<MailPreferencesSettings />));
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("Storage quota exceeded");
        });
        await act(async () => {
            const choice = host.querySelector<HTMLSelectElement>('[aria-label="Inbox row style"]');
            choice.value = "classic";
            choice.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect(host.querySelector('[role="alert"]')?.textContent).toContain("Storage quota exceeded");
        expect(host.querySelector<HTMLSelectElement>('[aria-label="Inbox row style"]').value).toBe("minimalist");
    });

    it("does not send a bound draft through a different connected Google account", async () => {
        const draft = getWorkCollectionStore<MailMessage>("mail", scope).upsert(
            message({
                folder: "drafts",
                googleAccount: "other@example.com",
                from: "other@example.com",
                body: "Keep this body",
            })
        );
        await act(async () => root.render(<MailSection scope={scope} />));
        await act(async () => {
            const select = host.querySelector<HTMLSelectElement>('[aria-label="Mail source"]');
            select.value = "gmail";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
        await act(async () => root.render(<MailSection scope={scope} recordId={draft.id} />));
        const send = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
            (button) => button.textContent === "Send with Gmail"
        );
        expect(send.disabled).toBe(true);
        expect(host.textContent).toContain("This draft belongs to other@example.com");
        expect(host.querySelector<HTMLInputElement>('[aria-label="Draft from"]').value).toBe("other@example.com");
        expect(command.mock.calls.some(([request]) => request.action === "mail.send")).toBe(false);
        expect(getWorkCollectionStore<MailMessage>("mail", scope).snapshot().records[0].body).toBe("Keep this body");
    });
});

it("baselines inbox history, deduplicates new arrivals, and isolates Google accounts", () => {
    const tracker = new MailArrivalTracker();
    const baseline = Date.parse("2026-11-20T10:00:00Z");
    expect(tracker.arrivals("owner", [message()], baseline)).toEqual([]);
    const fresh = message({ id: "new", date: "2026-11-20T10:01:00Z" });
    const old = message({ id: "history", date: "2026-10-01T10:00:00Z" });
    const read = message({ id: "read", date: fresh.date, unread: false });
    expect(tracker.arrivals("owner", [fresh, old, read])).toEqual([fresh]);
    expect(tracker.arrivals("owner", [fresh])).toEqual([]);
    expect(tracker.arrivals("other", [fresh])).toEqual([]);
});

it("delivers only newly arrived inbox mail after a successful initial sync", async () => {
    let messages = [
        {
            id: "baseline",
            threadId: "t",
            from: "Ada",
            to: "owner@example.com",
            subject: "Existing mail",
            body: "Old body",
            date: new Date(Date.now() - 60000).toISOString(),
            labelIds: ["INBOX", "UNREAD"],
        },
    ];
    command.mockImplementation(async (request) => (request.action === "mail.list" ? { messages } : { id: "sent" }));
    await act(async () => root.render(<MailSection scope={scope} />));
    await act(async () => {
        const select = host.querySelector<HTMLSelectElement>('[aria-label="Mail source"]');
        select.value = "gmail";
        select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(notify).not.toHaveBeenCalled();
    messages = [
        ...messages,
        {
            id: "arrival",
            threadId: "t2",
            from: "Grace",
            to: "owner@example.com",
            subject: "New arrival",
            body: "New body",
            date: new Date(Date.now() + 1000).toISOString(),
            labelIds: ["INBOX", "UNREAD"],
        },
    ];
    await act(async () => click("Sync Gmail"));
    expect(notify).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "mail", title: "New mail", body: "Grace: New arrival" })
    );
    await act(async () => click("Sync Gmail"));
    expect(notify).toHaveBeenCalledTimes(1);
});
