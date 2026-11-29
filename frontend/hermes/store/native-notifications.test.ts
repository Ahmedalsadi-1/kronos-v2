// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchNativeNotification, sendTestNativeNotification, setNativeNotifyEnabled } from "./native-notifications";

const mocks = vi.hoisted(() => ({ notify: vi.fn(), sound: vi.fn(), preview: vi.fn() }));
vi.mock("@hermes/store/gateway", async () => ({ $gateway: (await import("nanostores")).atom(null) }));
vi.mock("@hermes/store/session", async () => ({
    $activeSessionId: (await import("nanostores")).atom("active-session"),
}));
vi.mock("@hermes/store/prompts", () => ({ clearApprovalRequest: vi.fn() }));
vi.mock("@hermes/store/notify-baseline", () => ({ withinNativeNotifyBaseline: () => false }));
vi.mock("@hermes/lib/completion-sound", () => ({
    playCompletionSound: mocks.sound,
    previewCompletionSound: mocks.preview,
}));

beforeEach(() => {
    mocks.notify.mockResolvedValue(true);
    setNativeNotifyEnabled(true);
    Object.defineProperty(window, "hermesDesktop", { configurable: true, value: { notify: mocks.notify } });
    vi.spyOn(document, "hasFocus").mockReturnValue(false);
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    delete (window as unknown as { hermesDesktop?: unknown }).hermesDesktop;
});

describe("native notification sound routing", () => {
    it("silences the OS default sound and routes attention cues through the volume-aware sound bank", async () => {
        dispatchNativeNotification({ kind: "approval", sessionId: "approval-session", title: "Approval needed" });
        await Promise.resolve();
        await Promise.resolve();
        expect(mocks.notify).toHaveBeenCalledWith(expect.objectContaining({ title: "Approval needed", silent: true }));
        expect(mocks.sound).toHaveBeenCalledWith("approval-session");
        setNativeNotifyEnabled(false);
        dispatchNativeNotification({ kind: "approval", sessionId: "other-session", title: "Disabled" });
        expect(mocks.notify).toHaveBeenCalledTimes(1);
    });

    it("does not duplicate the gateway completion cue, and keeps explicit test notifications audible through preview", async () => {
        dispatchNativeNotification({ kind: "turnDone", sessionId: "active-session", title: "Done" });
        await Promise.resolve();
        await Promise.resolve();
        expect(mocks.notify).toHaveBeenCalledWith(expect.objectContaining({ title: "Done", silent: true }));
        expect(mocks.sound).not.toHaveBeenCalled();
        expect(await sendTestNativeNotification("Test", "Test body")).toBe(true);
        expect(mocks.notify).toHaveBeenLastCalledWith({
            title: "Test",
            body: "Test body",
            kind: "turnDone",
            silent: true,
        });
        expect(mocks.preview).toHaveBeenCalledTimes(1);
    });
});
