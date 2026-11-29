// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { EventEmitter } from "node:events";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { editWithAgentProvider } from "./kronrender-agent-provider";
const mocks = vi.hoisted(() => ({ spawn: vi.fn(), readFile: vi.fn(), realpath: vi.fn(), stat: vi.fn() }));
vi.mock("node:child_process", () => ({ spawn: mocks.spawn }));
vi.mock("node:fs/promises", () => ({ readFile: mocks.readFile, realpath: mocks.realpath, stat: mocks.stat }));
vi.mock("./hermes-runtime", () => ({ resolveHermesBinary: async () => "/runtime/bin/hermes" }));
vi.mock("./managed-agent-environment", () => ({
    managedAgentEnvironment: () => ({ HERMES_HOME: "/managed", PATH: "/bin" }),
}));
const Input = {
    prompt: "Make only her hair blonde; preserve her face and glasses",
    aspectRatio: "3:4",
    dataUrl: "data:image/png;base64,aGVsbG8=",
};
const Png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
function childResult(result: Record<string, unknown>) {
    const child = new EventEmitter() as any;
    child.stdout = new EventEmitter();
    child.stderr = { resume: vi.fn() };
    child.stdin = new EventEmitter();
    child.kill = vi.fn();
    child.stdin.end = vi.fn(() =>
        queueMicrotask(() => {
            child.stdout.emit("data", Buffer.from(JSON.stringify(result) + "\n"));
            child.emit("close", 0);
        })
    );
    mocks.spawn.mockReturnValue(child);
    return child;
}
beforeEach(() => {
    vi.clearAllMocks();
    mocks.realpath.mockImplementation(async (path) => path);
    mocks.stat.mockResolvedValue({ size: 8 });
    mocks.readFile.mockResolvedValue(Png);
});
describe("KronOS account image provider", () => {
    it("uses the existing managed provider and passes reference pixels over stdin without putting credentials in arguments", async () => {
        const child = childResult({
            success: true,
            image: "/managed/cache/generated/images/edit.png",
            provider: "openai-codex",
            model: "gpt-image-2-medium",
            reported_size: "768x1024",
        });
        const signal = new AbortController().signal;
        const result = await editWithAgentProvider(Input, signal);
        expect(mocks.spawn).toHaveBeenCalledWith("/runtime/bin/python", ["-c", expect.any(String)], {
            env: { HERMES_HOME: "/managed", PATH: "/bin", HERMES_DISABLE_LAZY_INSTALLS: "1" },
            signal,
            windowsHide: true,
            stdio: ["pipe", "pipe", "pipe"],
        });
        expect(JSON.parse(child.stdin.end.mock.calls[0][0])).toEqual(Input);
        expect(result).toMatchObject({
            provider: "openai-codex",
            model: "gpt-image-2-medium",
            dataUrl: `data:image/png;base64,${Png.toString("base64")}`,
            reportedSize: "768x1024",
        });
    });
    it("reports provider rejection without reading output or invoking another renderer", async () => {
        childResult({ success: false, error: "Image edits are unavailable for this account" });
        await expect(editWithAgentProvider(Input, new AbortController().signal)).rejects.toThrow(
            "unavailable for this account"
        );
        expect(mocks.readFile).not.toHaveBeenCalled();
        expect(mocks.spawn).toHaveBeenCalledTimes(1);
    });
    it("rejects paths outside the managed generated-image cache and invalid image bytes", async () => {
        childResult({ success: true, image: "/private/file.png" });
        await expect(editWithAgentProvider(Input, new AbortController().signal)).rejects.toThrow("invalid image asset");
        expect(mocks.readFile).not.toHaveBeenCalled();
        childResult({ success: true, image: "/managed/cache/generated/images/edit.png" });
        mocks.readFile.mockResolvedValue(Buffer.from("not an image"));
        await expect(editWithAgentProvider(Input, new AbortController().signal)).rejects.toThrow(
            "unsupported image asset"
        );
    });
});
