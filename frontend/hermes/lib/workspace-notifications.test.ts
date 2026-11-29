// @vitest-environment jsdom

import { $nativeNotifyPrefs } from "@hermes/store/native-notifications";
import {
    $notificationDeliveryPrefs,
    resolveNotificationDeliveryPrefs,
    setQuietHours,
    setWorkspaceNotificationEnabled,
} from "@hermes/store/notification-delivery";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deliverWorkspaceNotification } from "./workspace-notifications";

const mocks = vi.hoisted(() => ({ sound: vi.fn(), toast: vi.fn(), notify: vi.fn(), claim: vi.fn() }));
vi.mock("@hermes/lib/completion-sound", () => ({ playCompletionSound: mocks.sound }));
vi.mock("@hermes/store/notifications", () => ({ notify: mocks.toast }));
vi.mock("@hermes/store/native-notifications", async () => ({
    $nativeNotifyPrefs: (await import("nanostores")).atom({ enabled: true }),
}));

beforeEach(() => {
    localStorage.clear();
    $notificationDeliveryPrefs.set(resolveNotificationDeliveryPrefs(null));
    $nativeNotifyPrefs.set({ ...$nativeNotifyPrefs.get(), enabled: true });
    mocks.notify.mockResolvedValue(true);
    mocks.claim.mockResolvedValue(true);
    Object.defineProperty(window, "api", { configurable: true, value: { claimNotificationCue: mocks.claim } });
    Object.defineProperty(window, "hermesDesktop", { configurable: true, value: { notify: mocks.notify } });
});
afterEach(() => {
    vi.clearAllMocks();
    delete (window as unknown as { api?: unknown }).api;
    delete (window as unknown as { hermesDesktop?: unknown }).hermesDesktop;
});

describe("workspace event delivery", () => {
    it("delivers only one persisted event across calls and atomically yields to another window", async () => {
        const input = { kind: "mail" as const, id: "account:message-1", title: "New mail", body: "From Alex" };
        expect(await deliverWorkspaceNotification(input)).toBe(true);
        expect(mocks.notify).toHaveBeenCalledWith(
            expect.objectContaining({ title: "New mail", body: "From Alex", silent: true })
        );
        expect(await deliverWorkspaceNotification(input)).toBe(false);
        expect(mocks.toast).toHaveBeenCalledTimes(1);
        mocks.claim.mockResolvedValue(false);
        expect(await deliverWorkspaceNotification({ ...input, id: "message-2" })).toBe(false);
        expect(mocks.toast).toHaveBeenCalledTimes(1);
    });

    it("obeys workspace and global toggles without dropping or rewriting the underlying event", async () => {
        const input = Object.freeze({ kind: "calendar" as const, id: "upcoming-event", title: "Meeting soon" });
        setWorkspaceNotificationEnabled("calendar", false);
        expect(await deliverWorkspaceNotification(input)).toBe(false);
        setWorkspaceNotificationEnabled("calendar", true);
        $nativeNotifyPrefs.set({ ...$nativeNotifyPrefs.get(), enabled: false });
        expect(await deliverWorkspaceNotification(input)).toBe(false);
        $nativeNotifyPrefs.set({ ...$nativeNotifyPrefs.get(), enabled: true });
        expect(await deliverWorkspaceNotification(input)).toBe(true);
        expect(input).toEqual({ kind: "calendar", id: "upcoming-event", title: "Meeting soon" });
    });

    it("keeps banners and navigation actions during quiet hours and isolates OS rejection", async () => {
        setQuietHours({ enabled: true, start: "00:00", end: "00:00" });
        const open = vi.fn();
        mocks.notify.mockRejectedValue(new Error("OS permission denied"));
        expect(
            await deliverWorkspaceNotification({
                kind: "mentions",
                id: "record-reference",
                title: "Record mentioned",
                onOpen: open,
            })
        ).toBe(true);
        expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ action: { label: "Open", onClick: open } }));
        expect(mocks.notify).toHaveBeenCalledWith(expect.objectContaining({ silent: true }));
    });
});
