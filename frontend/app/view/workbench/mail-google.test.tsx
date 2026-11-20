// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleMailMessage } from "@/types/google-workspace";
import { act, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MailSection } from "./mail";
import { googleMailLabels, googleMailRecord } from "./mail-google";
import type { MailMessage } from "./mail-model";
import { getWorkCollectionStore } from "./workbench-store";

const { command } = vi.hoisted(() => ({ command: vi.fn() }));
vi.mock("./google-workspace", () => ({
    GoogleConnection: ({ onChange }) => {
        useEffect(() => {
            onChange?.({ configured: true, connected: true, email: "owner@example.com" });
        }, [onChange]);
        return null;
    },
    googleWorkspace: command,
}));

let root: ReturnType<typeof createRoot>;
let host: HTMLDivElement;
let scope: string;
const RemoteMessage: GoogleMailMessage = {
    id: "remote1",
    threadId: "thread1",
    from: "Sender <sender@example.com>",
    to: "owner@example.com",
    subject: "Live message",
    body: "Message fetched from Gmail",
    date: "2026-11-20T10:00:00Z",
    labelIds: ["INBOX", "UNREAD"],
};

beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    scope = `gmail-ui-${crypto.randomUUID()}`;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    command.mockReset();
    command.mockImplementation(async (request) => {
        if (request.action === "mail.list") return { messages: [RemoteMessage] };
        if (request.action === "mail.modify")
            return { ...RemoteMessage, labelIds: request.removeLabelIds?.includes("INBOX") ? [] : ["INBOX"] };
        if (request.action === "mail.send") return { id: "sent1", threadId: "thread1" };
        throw new Error("Unexpected Google operation");
    });
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});

function click(label: string) {
    const element = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (button) => button.getAttribute("aria-label") === label || button.textContent?.trim() === label
    );
    if (!element) throw new Error(`Missing button: ${label}`);
    element.click();
}
async function chooseGoogle() {
    await act(async () => root.render(<MailSection scope={scope} />));
    await act(async () => {
        const select = host.querySelector<HTMLSelectElement>('[aria-label="Mail source"]');
        select.value = "gmail";
        select.dispatchEvent(new Event("change", { bubbles: true }));
    });
}

it("loads Gmail and changes remote read/archive labels instead of writing a fake local message", async () => {
    await chooseGoogle();
    expect(command).toHaveBeenCalledWith(expect.objectContaining({ action: "mail.list", query: "in:inbox" }));
    await act(async () => click("Read Live message"));
    expect(command).toHaveBeenCalledWith(
        expect.objectContaining({ action: "mail.modify", id: "remote1", removeLabelIds: ["UNREAD"] })
    );
    expect(host.textContent).toContain("Message fetched from Gmail");
    await act(async () => click("Archive email"));
    expect(command).toHaveBeenCalledWith(
        expect.objectContaining({
            action: "mail.modify",
            id: "remote1",
            removeLabelIds: expect.arrayContaining(["INBOX"]),
        })
    );
    expect(getWorkCollectionStore("mail", scope).snapshot().records).toHaveLength(0);
});

it("sends only on click with a persisted request identity and retains an uncertain draft without retrying", async () => {
    const store = getWorkCollectionStore<MailMessage>("mail", scope);
    const draft = store.upsert({
        subject: "Reply",
        from: "owner@example.com",
        to: "sender@example.com",
        cc: "",
        body: "Real draft",
        date: new Date().toISOString(),
        folder: "drafts",
        unread: false,
        starred: false,
    });
    command.mockImplementation(async (request) => {
        if (request.action === "mail.list") return { messages: [] };
        if (request.action === "mail.send") throw new Error("Connection closed");
        throw new Error("Unexpected operation");
    });
    await chooseGoogle();
    await act(async () => click("Drafts"));
    await act(async () => click("Read Reply"));
    expect(command.mock.calls.some(([request]) => request.action === "mail.send")).toBe(false);
    await act(async () => click("Send with Gmail"));
    const saved = store.snapshot().records.find((record) => record.id === draft.id);
    expect(saved.deliveryState).toBe("uncertain");
    expect(saved.body).toBe("Real draft");
    expect(command).toHaveBeenCalledWith(
        expect.objectContaining({ action: "mail.send", requestId: saved.sendRequestId, to: "sender@example.com" })
    );
    expect(host.textContent).toContain("Check Gmail Sent");
    expect(
        [...host.querySelectorAll<HTMLButtonElement>("button")].find(
            (button) => button.textContent === "Send with Gmail"
        ).disabled
    ).toBe(true);
    expect(command.mock.calls.filter(([request]) => request.action === "mail.send")).toHaveLength(1);
});

it("maps Gmail identity and folder changes without permanent deletion", () => {
    const record = googleMailRecord(RemoteMessage, "owner@example.com");
    expect(record).toMatchObject({ googleId: "remote1", folder: "inbox", unread: true });
    expect(googleMailLabels(record, { folder: "trash" })).toEqual({
        addLabelIds: ["TRASH"],
        removeLabelIds: ["INBOX"],
    });
    expect(googleMailRecord({ ...RemoteMessage, labelIds: ["SENT"] }, "owner@example.com").folder).toBe("sent");
});
