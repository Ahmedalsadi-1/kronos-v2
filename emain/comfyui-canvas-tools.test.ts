// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it, vi } from "vitest";
import { runComfyCanvasTool } from "./comfyui-canvas-tools";
import type { ComfyUiClient } from "./comfyui-client";

const Origin = "http://127.0.0.1:8188";
const Png = "data:image/png;base64,iVBORw0KGgo=";
const ImageRef = { filename: "result.png", subfolder: "", type: "output" };

describe("KronRender canvas bridge", () => {
    it("uploads the exact native composition in the owning workspace and returns its reference", async () => {
        const workspaceSurfaceControl = vi.fn(async (input: { text: string }) => {
            const { method } = JSON.parse(input.text);
            return JSON.stringify({
                success: true,
                message: JSON.stringify(
                    method === "read_render_chunk"
                        ? { data: Png }
                        : {
                              transferId: "selection",
                              chunkCount: 1,
                              nodeIds: ["a"],
                              width: 300,
                              height: 200,
                              bounds: { x: 1, y: 2, width: 300, height: 200 },
                          }
                ),
            });
        });
        const execute = vi.fn(async () => ({ inputImage: { filename: "input.png", subfolder: "", type: "input" } }));
        const result = await runComfyCanvasTool(
            "prepare_canvas",
            { nodeIds: ["a"] },
            {
                bridge: { workspaceSurfaceControl },
                client: { execute } as unknown as ComfyUiClient,
                workspaceId: "workspace-a",
                origin: Origin,
            }
        );
        expect(JSON.parse(workspaceSurfaceControl.mock.calls[0][0].text)).toEqual({
            method: "get_render_selection",
            params: { nodeIds: ["a"], transfer: true },
        });
        expect(execute).toHaveBeenCalledWith(
            { action: "upload", origin: Origin, dataUrl: Png },
            "workspace-a",
            undefined
        );
        expect(result.content[1]).toMatchObject({ type: "image", data: "iVBORw0KGgo=" });
    });

    it("checks output ownership before inserting and propagates foreign job rejection", async () => {
        const workspaceSurfaceControl = vi.fn();
        const execute = vi.fn(async () => {
            throw new Error("This image job was not submitted by KronOS");
        });
        await expect(
            runComfyCanvasTool(
                "place_on_canvas",
                { id: "foreign", image: ImageRef },
                {
                    bridge: { workspaceSurfaceControl },
                    client: { execute } as unknown as ComfyUiClient,
                    workspaceId: "workspace-a",
                    origin: Origin,
                }
            )
        ).rejects.toThrow("not submitted");
        expect(workspaceSurfaceControl).not.toHaveBeenCalled();
    });

    it("inserts only verified image bytes and preserves canvas failures", async () => {
        const execute = vi.fn(async () => ({ imageData: Png }));
        const workspaceSurfaceControl = vi.fn(async (input: { text: string }) => {
            const { method } = JSON.parse(input.text);
            return JSON.stringify(
                method === "place_render_image"
                    ? { success: false, message: "Canvas is closed" }
                    : { success: true, message: "{}" }
            );
        });
        await expect(
            runComfyCanvasTool(
                "place_on_canvas",
                { id: "owned", image: ImageRef, x: 40, width: 400 },
                {
                    bridge: { workspaceSurfaceControl },
                    client: { execute } as unknown as ComfyUiClient,
                    workspaceId: "workspace-a",
                    origin: Origin,
                }
            )
        ).rejects.toThrow("Canvas is closed");
        expect(execute).toHaveBeenCalledWith(
            { action: "image", origin: Origin, id: "owned", image: ImageRef },
            "workspace-a",
            undefined
        );
        expect(
            workspaceSurfaceControl.mock.calls
                .map(([input]) => JSON.parse(input.text))
                .find((call) => call.method === "place_render_image")
        ).toMatchObject({
            method: "place_render_image",
            params: { transferId: expect.any(String), promptId: "owned", x: 40, width: 400 },
        });
    });

    it("bounds RPC payloads for full-resolution outputs and discards staged bytes after placement", async () => {
        const dataUrl = "data:image/png;base64," + "A".repeat(3000000);
        const requests: { method: string; params: Record<string, any> }[] = [];
        const workspaceSurfaceControl = vi.fn(async (input: { text: string }) => {
            requests.push(JSON.parse(input.text));
            return JSON.stringify({ success: true, message: JSON.stringify({ success: true, nodeId: "output" }) });
        });
        await runComfyCanvasTool(
            "place_on_canvas",
            { id: "owned", image: ImageRef },
            {
                bridge: { workspaceSurfaceControl },
                client: { execute: async () => ({ imageData: dataUrl }) } as unknown as ComfyUiClient,
                workspaceId: "workspace-a",
                origin: Origin,
            }
        );
        const chunks = requests.filter((call) => call.method === "write_render_chunk");
        expect(chunks.length).toBeGreaterThan(20);
        expect(chunks.every((call) => call.params.data.length <= 128000)).toBe(true);
        expect(chunks.map((call) => call.params.data).join("")).toBe(dataUrl);
        expect(requests.at(-1).method).toBe("discard_render_transfer");
    });
});
