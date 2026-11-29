// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { randomUUID } from "node:crypto";

export type CanvasBridge = { workspaceSurfaceControl(input: { action: string; text: string }): Promise<string> };

async function canvasRequest(bridge: CanvasBridge, method: string, params: Record<string, unknown>) {
    const envelope = JSON.parse(
        await bridge.workspaceSurfaceControl({ action: "os.design.editor", text: JSON.stringify({ method, params }) })
    );
    if (envelope.success !== true) throw new Error(envelope.message || "The canvas request failed.");
    const result = JSON.parse(envelope.message);
    if (!result || result.isError || result.error) throw new Error(result?.error || "The canvas returned no result.");
    return result;
}

export async function exportCanvasImage(bridge: CanvasBridge, nodeIds?: string[], signal?: AbortSignal) {
    const selection = await canvasRequest(bridge, "get_render_selection", {
        nodeIds,
        transfer: true,
    });
    let dataUrl = "";
    try {
        if (
            typeof selection.transferId !== "string" ||
            !Number.isInteger(selection.chunkCount) ||
            selection.chunkCount < 1 ||
            selection.chunkCount > 220
        )
            throw new Error("Invalid canvas composition transfer.");
        for (let index = 0; index < selection.chunkCount; index++) {
            signal?.throwIfAborted();
            const chunk = await canvasRequest(bridge, "read_render_chunk", {
                transferId: selection.transferId,
                index,
            });
            if (typeof chunk.data !== "string" || chunk.data.length > 128000)
                throw new Error("Invalid canvas composition chunk.");
            dataUrl += chunk.data;
        }
    } finally {
        await canvasRequest(bridge, "discard_render_transfer", { transferId: selection.transferId }).catch(() => {});
    }
    signal?.throwIfAborted();
    return { ...selection, dataUrl };
}

export async function placeCanvasImage(
    bridge: CanvasBridge,
    dataUrl: string,
    input: Record<string, unknown>,
    signal?: AbortSignal
) {
    const transferId = randomUUID();
    try {
        for (let offset = 0; offset < dataUrl.length; offset += 128000) {
            signal?.throwIfAborted();
            await canvasRequest(bridge, "write_render_chunk", {
                transferId,
                index: offset / 128000,
                data: dataUrl.slice(offset, offset + 128000),
            });
        }
        signal?.throwIfAborted();
        const result = await canvasRequest(bridge, "place_render_image", {
            transferId,
            promptId: input.id,
            name: input.name,
            x: input.x,
            y: input.y,
            width: input.width,
        });
        return result;
    } finally {
        await canvasRequest(bridge, "discard_render_transfer", { transferId }).catch(() => {});
    }
}
