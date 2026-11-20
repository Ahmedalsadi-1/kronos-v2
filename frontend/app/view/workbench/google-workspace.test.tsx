// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { GoogleWorkspaceStatus } from "@/types/google-workspace";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GoogleConnection, googleWorkspace } from "./google-workspace";

const fake = vi.hoisted(() => ({ command: vi.fn(), listeners: new Set<(status: GoogleWorkspaceStatus) => void>() }));
vi.mock("@/store/global", () => ({
    getApi: () => ({
        googleWorkspace: fake.command,
        onGoogleWorkspaceChanged: (callback) => {
            fake.listeners.add(callback);
            return () => fake.listeners.delete(callback);
        },
    }),
}));
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    fake.command.mockReset();
    fake.listeners.clear();
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});

it("ignores an old status response after a main-process account change and binds subsequent calls to the visible account", async () => {
    let finishStatus: (status: GoogleWorkspaceStatus) => void;
    fake.command.mockImplementation((command) =>
        command.action === "status"
            ? new Promise((resolve) => {
                  finishStatus = resolve;
              })
            : Promise.resolve({ id: "sent", threadId: "thread" })
    );
    const changed = vi.fn();
    await act(async () => root.render(<GoogleConnection onChange={changed} />));
    await act(async () => {
        for (const callback of fake.listeners)
            callback({ configured: true, connected: true, email: "second@example.com" });
    });
    await act(async () => finishStatus({ configured: true, connected: true, email: "first@example.com" }));
    expect(host.textContent).toContain("second@example.com");
    expect(host.textContent).not.toContain("first@example.com");
    await googleWorkspace({
        action: "mail.send",
        requestId: crypto.randomUUID(),
        to: "recipient@example.com",
        subject: "Draft",
        body: "Body",
    });
    expect(fake.command).toHaveBeenLastCalledWith(
        expect.objectContaining({ action: "mail.send", expectedEmail: "second@example.com" })
    );
    await googleWorkspace({
        action: "mail.send",
        requestId: crypto.randomUUID(),
        expectedEmail: "first@example.com",
        to: "recipient@example.com",
        subject: "Draft",
        body: "Body",
    });
    expect(fake.command).toHaveBeenLastCalledWith(expect.objectContaining({ expectedEmail: "first@example.com" }));
});

it("clears the account binding after disconnect broadcasts and refuses unbound writes", async () => {
    fake.command.mockResolvedValue({ configured: true, connected: true, email: "owner@example.com" });
    await act(async () => root.render(<GoogleConnection />));
    await act(async () => {
        for (const callback of fake.listeners) callback({ configured: true, connected: false });
    });
    await expect(googleWorkspace({ action: "events.delete", id: "event1" })).rejects.toThrow(
        "Refresh your Google connection"
    );
    expect(fake.command.mock.calls.filter(([command]) => command.action === "events.delete")).toHaveLength(0);
    expect(host.textContent).not.toContain("owner@example.com");
});
