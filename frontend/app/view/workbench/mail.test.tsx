// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MailSection } from "./mail";
import type { MailMessage } from "./mail-model";
import { getWorkCollectionStore } from "./workbench-store";

vi.mock("./google-workspace", () => ({ GoogleConnection: () => null, googleWorkspace: vi.fn() }));

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
const Scope = `mail-ui-${Date.now()}`;

beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

function button(label: string): HTMLButtonElement {
    const element = Array.from(container.querySelectorAll("button")).find(
        (item) => item.textContent?.trim() === label || item.getAttribute("aria-label") === label
    );
    if (!element) throw new Error(`Missing mail button: ${label}`);
    return element;
}

it("persists a local draft and reopens the same record in a second presentation", () => {
    act(() => root.render(<MailSection scope={Scope} />));
    expect(container.querySelector(".kw-mail-location")).toBeNull();
    expect(container.textContent).toContain("No messages here");
    act(() => button("Compose").click());
    expect(container.querySelector('[aria-label="Back to mail list"]')).not.toBeNull();
    const store = getWorkCollectionStore<MailMessage>("mail", Scope);
    const draft = store.snapshot().records[0];
    expect(draft.folder).toBe("drafts");
    expect(container.querySelector('textarea[aria-label="Draft message"]')).not.toBeNull();
    act(() => store.upsert({ ...draft, subject: "A real draft", body: "Keep this text" }));
    act(() => root.render(<MailSection scope={Scope} recordId={draft.id} compact />));
    expect((container.querySelector('input[aria-label="Draft subject"]') as HTMLInputElement).value).toBe(
        "A real draft"
    );
    expect((container.querySelector('textarea[aria-label="Draft message"]') as HTMLTextAreaElement).value).toBe(
        "Keep this text"
    );
    expect(container.textContent).toContain("Choose a connected Gmail account");
    expect(Array.from(container.querySelectorAll("button")).some((item) => item.textContent?.trim() === "Send")).toBe(
        false
    );
});

it("marks imported mail read, archives it, and restores without losing its body", async () => {
    const store = getWorkCollectionStore<MailMessage>("mail", `${Scope}-read`);
    const message = store.upsert({
        subject: "Original message",
        from: "Ada",
        to: "Me",
        cc: "",
        body: "Actual imported body",
        date: "2026-11-20T12:00:00Z",
        folder: "inbox",
        unread: true,
        starred: false,
    });
    act(() => root.render(<MailSection scope={`${Scope}-read`} />));
    await act(async () => button("Read Original message").click());
    expect(store.snapshot().records[0].unread).toBe(false);
    expect(container.textContent).toContain("Actual imported body");
    await act(async () => button("Archive email").click());
    expect(store.snapshot().records[0].folder).toBe("archive");
    act(() => root.render(<MailSection scope={`${Scope}-read`} recordId={message.id} />));
    await act(async () => button("Restore email").click());
    expect(store.snapshot().records[0].folder).toBe("inbox");
    expect(store.snapshot().records[0].body).toBe("Actual imported body");
});
