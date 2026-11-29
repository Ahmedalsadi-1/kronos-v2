// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { $nativeNotifyPrefs } from "@hermes/store/native-notifications";
import { $notificationDeliveryPrefs } from "@hermes/store/notification-delivery";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { startMailNotificationMonitor } from "./mail-notification-monitor";

const fake = vi.hoisted(() => ({
    command: vi.fn(),
    notify: vi.fn(async (_input: any) => true),
    changed: undefined as (status: any) => void,
    stopAccount: vi.fn(),
}));
vi.mock("@/store/global", () => ({
    getApi: () => ({
        googleWorkspace: fake.command,
        onGoogleWorkspaceChanged: (changed) => {
            fake.changed = changed;
            return fake.stopAccount;
        },
    }),
}));
vi.mock("./google-workspace", () => ({ googleWorkspace: fake.command }));
vi.mock("@hermes/lib/workspace-notifications", () => ({ deliverWorkspaceNotification: fake.notify }));
vi.mock("@hermes/store/native-notifications", async () => {
    const { atom } = await import("nanostores");
    return { $nativeNotifyPrefs: atom({ enabled: true }) };
});
vi.mock("@hermes/store/notification-delivery", async () => {
    const { atom } = await import("nanostores");
    return { $notificationDeliveryPrefs: atom({ workspace: { mail: true } }) };
});

let stop: () => void;
let messages: any[];
beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-20T10:00:00Z"));
    $nativeNotifyPrefs.set({ ...$nativeNotifyPrefs.get(), enabled: true });
    $notificationDeliveryPrefs.set({
        ...$notificationDeliveryPrefs.get(),
        workspace: { ...$notificationDeliveryPrefs.get().workspace, mail: true },
    });
    fake.command.mockReset();
    fake.notify.mockClear();
    fake.stopAccount.mockClear();
    messages = [mail("old", "2026-11-19T10:00:00Z")];
    fake.command.mockImplementation(async (request) =>
        request.action === "status" ? { configured: true, connected: true, email: "owner@example.com" } : { messages }
    );
});
afterEach(() => {
    stop?.();
    vi.useRealTimers();
});
function mail(id: string, date: string) {
    return {
        id,
        threadId: id,
        from: "Ada",
        to: "owner@example.com",
        subject: id,
        body: "Body",
        date,
        labelIds: ["INBOX", "UNREAD"],
    };
}
async function flush() {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
}

it("polls while Mail is closed, suppresses initial history, and delivers one new arrival", async () => {
    const open = vi.fn();
    stop = startMailNotificationMonitor(open);
    await flush();
    expect(fake.command).toHaveBeenCalledWith(
        expect.objectContaining({
            action: "mail.list",
            expectedEmail: "owner@example.com",
            query: "in:inbox is:unread",
        })
    );
    expect(fake.notify).not.toHaveBeenCalled();
    messages = [...messages, mail("new", "2026-11-20T10:00:30Z")];
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fake.notify).toHaveBeenCalledTimes(1);
    expect(fake.notify).toHaveBeenCalledWith(expect.objectContaining({ kind: "mail", body: "Ada: new" }));
    fake.notify.mock.calls[0][0].onOpen();
    expect(open).toHaveBeenCalledWith("gmail:owner%40example.com:new");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fake.notify).toHaveBeenCalledTimes(1);
    stop();
    const count = fake.command.mock.calls.length;
    await vi.advanceTimersByTimeAsync(600_000);
    expect(fake.command).toHaveBeenCalledTimes(count);
    expect(fake.stopAccount).toHaveBeenCalled();
});

it("does not fetch inboxes when disabled and creates a fresh baseline on reenable", async () => {
    $notificationDeliveryPrefs.set({
        ...$notificationDeliveryPrefs.get(),
        workspace: { ...$notificationDeliveryPrefs.get().workspace, mail: false },
    });
    stop = startMailNotificationMonitor();
    await flush();
    expect(fake.command.mock.calls.filter(([request]) => request.action === "mail.list")).toHaveLength(0);
    $notificationDeliveryPrefs.set({
        ...$notificationDeliveryPrefs.get(),
        workspace: { ...$notificationDeliveryPrefs.get().workspace, mail: true },
    });
    await flush();
    expect(fake.notify).not.toHaveBeenCalled();
    $nativeNotifyPrefs.set({ ...$nativeNotifyPrefs.get(), enabled: false });
    const count = fake.command.mock.calls.filter(([request]) => request.action === "mail.list").length;
    await vi.advanceTimersByTimeAsync(180_000);
    expect(fake.command.mock.calls.filter(([request]) => request.action === "mail.list")).toHaveLength(count);
    messages = [...messages, mail("arrived-while-disabled", new Date().toISOString())];
    $nativeNotifyPrefs.set({ ...$nativeNotifyPrefs.get(), enabled: true });
    await flush();
    expect(fake.notify).not.toHaveBeenCalled();
});

it("ignores a stale inbox response after account switch and baselines the new mailbox", async () => {
    let finish: (value: any) => void;
    fake.command.mockImplementation((request) =>
        request.action === "status"
            ? Promise.resolve({ configured: true, connected: true, email: "owner@example.com" })
            : request.expectedEmail === "owner@example.com"
              ? new Promise((resolve) => {
                    finish = resolve;
                })
              : Promise.resolve({ messages: [mail("different-account-history", "2026-11-19T10:00:00Z")] })
    );
    stop = startMailNotificationMonitor();
    await flush();
    fake.changed({ configured: true, connected: true, email: "other@example.com" });
    await flush();
    finish({ messages: [mail("stale-arrival", "2026-11-20T10:01:00Z")] });
    await flush();
    expect(fake.notify).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    const requests = fake.command.mock.calls.filter(([request]) => request.action === "mail.list");
    expect(requests[requests.length - 1][0].expectedEmail).toBe("other@example.com");
});
