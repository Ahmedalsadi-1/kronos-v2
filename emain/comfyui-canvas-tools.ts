// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import type { ComfyImage } from "../frontend/types/comfyui";
import { exportCanvasImage, placeCanvasImage, type CanvasBridge } from "./canvas-image-bridge";
import type { ComfyUiClient } from "./comfyui-client";

export async function runComfyCanvasTool(
    operation: "prepare_canvas" | "place_on_canvas",
    input: Record<string, unknown>,
    context: { bridge: CanvasBridge; client: ComfyUiClient; workspaceId: string; origin: string; signal?: AbortSignal }
) {
    const { bridge, client, workspaceId, origin, signal } = context;
    signal?.throwIfAborted();
    if (operation === "prepare_canvas") {
        const selection = await exportCanvasImage(bridge, input.nodeIds as string[], signal);
        const { dataUrl } = selection;
        const { inputImage } = await client.execute({ action: "upload", origin, dataUrl }, workspaceId, signal);
        return {
            content: [
                {
                    type: "text" as const,
                    text: JSON.stringify({
                        origin,
                        inputImage,
                        nodeIds: selection.nodeIds,
                        bounds: selection.bounds,
                        width: selection.width,
                        height: selection.height,
                    }),
                },
                { type: "image" as const, mimeType: "image/png", data: dataUrl.split(",")[1] },
            ],
        };
    }
    const { imageData } = await client.execute(
        { action: "image", origin, id: input.id as string, image: input.image as ComfyImage },
        workspaceId,
        signal
    );
    signal?.throwIfAborted();
    const result = await placeCanvasImage(bridge, imageData, input, signal);
    return { content: [{ type: "text" as const, text: JSON.stringify(result) }] };
}
