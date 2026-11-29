import { beforeEach, expect, test, vi } from "vitest";
import { decideComponentGate, gateChoices } from "./component-lab-approval";
const state = vi.hoisted(() => ({ current: null as any, clear: vi.fn(), replay: vi.fn() }));
vi.mock("@hermes/store/prompts", () => ({
    sessionApprovalRequest: () => ({ get: () => state.current }),
    clearApprovalRequest: state.clear,
    replayPendingApproval: state.replay,
}));
beforeEach(() => {
    vi.clearAllMocks(); state.replay.mockResolvedValue(undefined);
    state.current = { sessionId: "session-a", requestId: "request-1", command: "echo test", description: "test" };
});
test("preserves backend-restricted choices", () => {
    expect(gateChoices({ ...state.current, choices: ["once", "deny"] })).toEqual(["once", "deny"]);
    expect(gateChoices({ ...state.current, allowPermanent: false })).not.toContain("always");
    expect(gateChoices({ ...state.current, smartDenied: true })).toEqual(["once", "deny"]);
});
test("sends the exact session and request before clearing and replaying", async () => {
    const gateway = { request: vi.fn().mockResolvedValue({ resolved: true }) };
    await decideComponentGate(gateway, state.current, "once");
    expect(gateway.request).toHaveBeenCalledWith("approval.respond", {
        choice: "once",
        request_id: "request-1",
        session_id: "session-a",
    });
    expect(state.clear).toHaveBeenCalledWith("session-a", "request-1");
    expect(state.replay).toHaveBeenCalledWith(gateway, "session-a");
});
test("keeps a rejected transport request pending for retry", async () => {
    await expect(
        decideComponentGate({ request: vi.fn().mockRejectedValue(new Error("offline")) }, state.current, "deny")
    ).rejects.toThrow("offline");
    expect(state.clear).not.toHaveBeenCalled();
});
test("cannot answer a stale or replaced approval", async () => {
    const old = { ...state.current };
    state.current = { ...state.current, requestId: "request-2" };
    const gateway = { request: vi.fn() };
    await expect(decideComponentGate(gateway, old, "once")).rejects.toThrow("no longer pending");
    expect(gateway.request).not.toHaveBeenCalled();
});
test("cannot widen a backend restriction", async () => {
    state.current.choices = ["deny"];
    await expect(decideComponentGate({ request: vi.fn() }, state.current, "always")).rejects.toThrow("unavailable");
});
