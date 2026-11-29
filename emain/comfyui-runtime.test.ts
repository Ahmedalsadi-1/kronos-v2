// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { EventEmitter } from "node:events";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ensureKronRender, stopKronRender } from "./comfyui-runtime";

const mocks = vi.hoisted(() => ({ spawn: vi.fn() }));
vi.mock("node:child_process", () => ({ spawn: mocks.spawn }));
vi.mock("node:fs", () => ({ existsSync: () => true, mkdirSync: vi.fn(), readFileSync: () => "{}" }));
vi.mock("./emain-platform", () => ({ getWaveDataDir: () => "/data" }));
vi.mock("./comfyui-client", () => ({ ComfyUiClient: class {} }));

beforeEach(() => {
    mocks.spawn.mockReset();
    vi.stubEnv("KRONOS_RENDER_ROOT", "/render");
    vi.stubEnv("KRONOS_RENDER_PYTHON", "/render/python");
    vi.stubEnv("KRONOS_RENDER_HOME", "/render/data");
});
afterEach(() => {
    stopKronRender();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

test("reuses a healthy engine without launching another process", async () => {
    vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json({ system: {} }))
    );
    await ensureKronRender();
    expect(mocks.spawn).not.toHaveBeenCalled();
});

test("overlapping startup callers share one launch and wait for engine readiness", async () => {
    const child = Object.assign(new EventEmitter(), { stderr: new EventEmitter(), kill: vi.fn() });
    mocks.spawn.mockReturnValue(child);
    vi.stubGlobal(
        "fetch",
        vi
            .fn()
            .mockRejectedValueOnce(new Error("not listening"))
            .mockImplementation(async () => Response.json({ system: {} }))
    );
    const first = ensureKronRender();
    expect(ensureKronRender()).toBe(first);
    await first;
    expect(mocks.spawn).toHaveBeenCalledOnce();
    expect(mocks.spawn.mock.calls[0][1]).toContain("--front-end-root");
});

test("reports the engine's startup error and allows a later connection attempt", async () => {
    const child = Object.assign(new EventEmitter(), { stderr: new EventEmitter(), kill: vi.fn() });
    mocks.spawn.mockImplementation(() => {
        queueMicrotask(() => {
            child.stderr.emit("data", Buffer.from("Missing render dependency"));
            child.emit("exit", 1, null);
        });
        return child;
    });
    const probe = vi.fn().mockRejectedValue(new Error("not listening"));
    vi.stubGlobal("fetch", probe);
    await expect(ensureKronRender()).rejects.toThrow("Engine exited (1). Missing render dependency");
    probe.mockImplementation(async () => Response.json({ system: {} }));
    await expect(ensureKronRender()).resolves.toBeUndefined();
    expect(mocks.spawn).toHaveBeenCalledOnce();
});
