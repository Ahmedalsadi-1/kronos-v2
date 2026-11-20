// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { afterEach, describe, expect, it, vi } from "vitest";
import { sendRpcCommand, setDefaultRouter } from "./wshrpcutil-base";

vi.mock("@/app/store/wps", () => ({}));
vi.mock("@/app/store/wshclient", () => ({ WshClient: class {} }));
vi.mock("@/app/store/wshrouter", () => ({ WshRouter: class {} }));
vi.mock("@/util/endpoints", () => ({}));
vi.mock("./ws", () => ({}));

afterEach(() => vi.useRealTimers());
describe("RPC request cancellation", () => {
    it("registers the response before dispatching a synchronous local command", async () => {
        const pending = new Map<string, ClientRpcEntry>();
        setDefaultRouter({
            recvRpcMessage: (msg: RpcMessage) => {
                if (msg.command) pending.get(msg.reqid)?.msgFn({ resid: msg.reqid, data: "local result" });
            },
        } as any);
        const generator = sendRpcCommand(pending, { reqid: "local", command: "local" });
        const next = generator.next();
        let settled = false;
        void next.then(() => (settled = true));
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
        expect(settled).toBe(true);
        expect(await next).toEqual({ value: "local result", done: false });
        await generator.return(undefined);
        expect(pending.size).toBe(0);
    });

    it("releases primed response state when dispatch fails", async () => {
        vi.useFakeTimers();
        setDefaultRouter({
            recvRpcMessage: () => {
                throw new Error("Route disconnected");
            },
        } as any);
        const pending = new Map<string, ClientRpcEntry>();
        expect(() => sendRpcCommand(pending, { reqid: "failed", command: "snapshot", timeout: 100 })).toThrow(
            "Route disconnected"
        );
        await Promise.resolve();
        await Promise.resolve();
        expect(pending.size).toBe(0);
        expect(vi.getTimerCount()).toBe(0);
    });

    it("keeps multi-response streaming behavior until the consumer closes it", async () => {
        const recvRpcMessage = vi.fn();
        setDefaultRouter({ recvRpcMessage } as any);
        const pending = new Map<string, ClientRpcEntry>();
        const generator = sendRpcCommand(pending, { reqid: "stream", command: "watch" });
        const first = generator.next();
        pending.get("stream").msgFn({ resid: "stream", data: "first", cont: true });
        expect(await first).toEqual({ value: "first", done: false });
        const second = generator.next();
        pending.get("stream").msgFn({ resid: "stream", data: "last" });
        expect(await second).toEqual({ value: "last", done: false });
        expect(await generator.next()).toEqual({ value: undefined, done: true });
        expect(pending.size).toBe(0);
        expect(recvRpcMessage).toHaveBeenCalledTimes(1);
    });

    it("releases unary response state, cancellation listeners and timeout before resolving", async () => {
        vi.useFakeTimers();
        const recvRpcMessage = vi.fn();
        setDefaultRouter({ recvRpcMessage } as any);
        const pending = new Map<string, ClientRpcEntry>();
        const controller = new AbortController();
        const removeListener = vi.spyOn(controller.signal, "removeEventListener");
        const generator = sendRpcCommand(
            pending,
            { reqid: "unary", command: "snapshot", timeout: 100 },
            controller.signal
        );
        const response = generator.next(true);
        pending.get("unary").msgFn({ resid: "unary", data: { ok: true } });
        expect(await response).toEqual({ value: { ok: true }, done: true });
        expect(pending.size).toBe(0);
        expect(vi.getTimerCount()).toBe(0);
        expect(removeListener).toHaveBeenCalledWith("abort", expect.any(Function));
        controller.abort();
        await vi.advanceTimersByTimeAsync(100);
        expect(recvRpcMessage).toHaveBeenCalledTimes(1);
    });

    it("cancels a continuing stream when consumed as a unary request", async () => {
        const recvRpcMessage = vi.fn();
        setDefaultRouter({ recvRpcMessage } as any);
        const pending = new Map<string, ClientRpcEntry>();
        const generator = sendRpcCommand(pending, { reqid: "unary-stream", command: "watch" });
        const response = generator.next(true);
        pending.get("unary-stream").msgFn({ resid: "unary-stream", data: "first", cont: true });
        expect(await response).toEqual({ value: "first", done: true });
        expect(recvRpcMessage).toHaveBeenLastCalledWith({ reqid: "unary-stream", cancel: true });
        expect(pending.size).toBe(0);
    });

    it("cancels timed-out backend work and cleans up pending state", async () => {
        vi.useFakeTimers();
        const recvRpcMessage = vi.fn();
        setDefaultRouter({ recvRpcMessage } as any);
        const pending = new Map();
        const generator = sendRpcCommand(pending, { reqid: "read", command: "snapshot", timeout: 100 });
        const response = generator.next();
        const failure = expect(response).rejects.toThrow("EC-TIME");
        await vi.advanceTimersByTimeAsync(100);
        await failure;
        expect(recvRpcMessage).toHaveBeenLastCalledWith({ reqid: "read", cancel: true });
        expect(pending.size).toBe(0);
    });

    it("propagates caller cancellation once and removes its listener", async () => {
        const recvRpcMessage = vi.fn();
        setDefaultRouter({ recvRpcMessage } as any);
        const pending = new Map();
        const controller = new AbortController();
        const generator = sendRpcCommand(pending, { reqid: "write", command: "input" }, controller.signal);
        const response = generator.next();
        const failure = expect(response).rejects.toThrow("EC-CANCEL");
        controller.abort();
        await failure;
        expect(recvRpcMessage).toHaveBeenLastCalledWith({ reqid: "write", cancel: true });
        expect(recvRpcMessage).toHaveBeenCalledTimes(2);
        expect(pending.size).toBe(0);
    });

    it("keeps a renderer wait pending until it acknowledges cancellation", async () => {
        const recvRpcMessage = vi.fn();
        setDefaultRouter({ recvRpcMessage } as any);
        const pending = new Map();
        const controller = new AbortController();
        const generator = sendRpcCommand(
            pending,
            { reqid: "wait", command: "widgetwaitcondition" },
            controller.signal,
            true
        );
        const response = generator.next();
        controller.abort();
        expect(recvRpcMessage).toHaveBeenLastCalledWith({ reqid: "wait", cancel: true });
        expect(pending.has("wait")).toBe(true);
        pending.get("wait").msgFn({ resid: "wait", error: "Renderer cancelled the wait" });
        await expect(response).rejects.toThrow("Renderer cancelled the wait");
        expect(pending.size).toBe(0);
    });

    it("never dispatches an already cancelled command", () => {
        const recvRpcMessage = vi.fn();
        setDefaultRouter({ recvRpcMessage } as any);
        const controller = new AbortController();
        controller.abort();
        expect(() => sendRpcCommand(new Map(), { reqid: "write", command: "input" }, controller.signal)).toThrow(
            "before dispatch"
        );
        expect(recvRpcMessage).not.toHaveBeenCalled();
    });
});
