// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it, vi } from "vitest";
import { KronRenderAgentRuntime } from "./kronrender-agent-runtime";
vi.mock("./kronrender-agent-provider", () => ({ editWithAgentProvider: vi.fn() }));

const Png = "data:image/png;base64,iVBORw0KGgo=";
function fixture() {
    const requests: Array<{ method: string; params: Record<string, any> }> = [];
    const bridge = {
        workspaceSurfaceControl: vi.fn(async ({ text }: { text: string }) => {
            const request = JSON.parse(text);
            requests.push(request);
            const result =
                request.method === "get_render_selection"
                    ? { transferId: "export", chunkCount: 1, nodeIds: ["portrait"] }
                    : request.method === "read_render_chunk"
                      ? { data: Png }
                      : request.method === "place_render_image"
                        ? { success: true, nodeId: "blonde" }
                        : {};
            return JSON.stringify({ success: true, message: JSON.stringify(result) });
        }),
    };
    return { bridge, requests };
}
const result = {
    dataUrl: Png,
    provider: "openai-codex",
    model: "gpt-image-2-medium",
    reportedQuality: undefined,
    reportedSize: undefined,
};
const value = (response: any) => JSON.parse(response.content[0].text);

describe("KronRender agent-account editing", () => {
    it("edits exported pixels through the agent provider and only places an explicitly requested completed owned job", async () => {
        const { bridge, requests } = fixture();
        const edit = vi.fn(async () => result);
        const runtime = new KronRenderAgentRuntime(edit);
        const started = value(
            await runtime.execute(
                "edit_canvas",
                { prompt: "Only hair to blonde; preserve face and glasses", nodeIds: ["portrait"], aspectRatio: "3:4" },
                "a",
                bridge
            )
        );
        expect(edit).toHaveBeenCalledWith(
            { prompt: "Only hair to blonde; preserve face and glasses", dataUrl: Png, aspectRatio: "3:4" },
            expect.any(AbortSignal)
        );
        expect(requests.some((r) => r.method === "place_render_image")).toBe(false);
        await Promise.resolve();
        const observed = await runtime.execute("job", { id: started.id }, "a", bridge);
        expect(value(observed)).toMatchObject({
            state: "complete",
            provider: "openai-codex",
            model: "gpt-image-2-medium",
        });
        expect(observed.content[1]).toMatchObject({ type: "image", mimeType: "image/png", data: "iVBORw0KGgo=" });
        await expect(runtime.execute("job", { id: started.id }, "b", bridge)).rejects.toThrow("does not belong");
        await expect(runtime.execute("place_on_canvas", { id: started.id }, "b", bridge)).rejects.toThrow(
            "does not belong"
        );
        const placed = value(
            await runtime.execute("place_on_canvas", { id: started.id, name: "Blonde", x: 400 }, "a", bridge)
        );
        expect(placed.nodeId).toBe("blonde");
        expect(requests.find((r) => r.method === "place_render_image")?.params).toMatchObject({
            promptId: started.id,
            name: "Blonde",
            x: 400,
        });
        expect(requests.at(-1)?.method).toBe("discard_render_transfer");
    });

    it("reports the real provider failure without another provider or duplicate submission", async () => {
        const { bridge } = fixture();
        const edit = vi.fn(async () => {
            throw new Error("Account image quota exhausted");
        });
        const runtime = new KronRenderAgentRuntime(edit);
        const started = value(await runtime.execute("edit_canvas", { prompt: "Blonde hair" }, "a", bridge));
        await new Promise((resolve) => setTimeout(resolve, 0));
        const job = value(await runtime.execute("job", { id: started.id }, "a", bridge));
        expect(job).toMatchObject({ state: "failed", error: "Account image quota exhausted" });
        await expect(runtime.execute("place_on_canvas", { id: started.id }, "a", bridge)).rejects.toThrow("failed");
        expect(edit).toHaveBeenCalledTimes(1);
    });

    it("limits concurrent exports, cancels the exact owned edit and rejects stale jobs", async () => {
        const { bridge } = fixture();
        const edit = vi.fn(
            (_input: any, signal: AbortSignal) =>
                new Promise<typeof result>((_resolve, reject) =>
                    signal.addEventListener("abort", () => reject(Error("cancelled")))
                )
        );
        const runtime = new KronRenderAgentRuntime(edit);
        const pending = [
            runtime.execute("edit_canvas", { prompt: "one" }, "a", bridge),
            runtime.execute("edit_canvas", { prompt: "two" }, "a", bridge),
        ];
        await expect(runtime.execute("edit_canvas", { prompt: "three" }, "a", bridge)).rejects.toThrow(
            "Two image edits"
        );
        const [first] = await Promise.all(pending);
        const id = value(first).id;
        await expect(runtime.execute("cancel", { id }, "b", bridge)).rejects.toThrow("does not belong");
        expect(value(await runtime.execute("cancel", { id }, "a", bridge)).state).toBe("cancelled");
        expect(edit.mock.calls[0][1].aborted).toBe(true);
        await expect(runtime.execute("job", { id: "missing" }, "a", bridge)).rejects.toThrow("expired");
        runtime.dispose();
    });
});
