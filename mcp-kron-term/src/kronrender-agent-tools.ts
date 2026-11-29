// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { ToolOperationContext } from "./tool-execution.js";

type AgentRenderBridge = (
    operation: string,
    input: Record<string, unknown>,
    signal?: AbortSignal
) => Promise<CallToolResult>;
let bridge: AgentRenderBridge;
export function setKronRenderAgentBridge(value: AgentRenderBridge) {
    bridge = value;
}

export function registerKronRenderAgentTools(server: McpServer) {
    const id = z.string().uuid().describe("Exact ID returned by kronrender_edit_canvas in this workspace");
    const register = (operation: string, description: string, schema: z.ZodRawShape, readOnly = false) =>
        server.tool(
            `kronrender_${operation}`,
            description,
            schema,
            { readOnlyHint: readOnly, destructiveHint: operation === "cancel", idempotentHint: readOnly },
            async (input, extra) => {
                if (!bridge)
                    return {
                        isError: true,
                        content: [
                            {
                                type: "text" as const,
                                text: "Connect to the KronOS desktop to use the agent image provider.",
                            },
                        ],
                    };
                return bridge(operation, input, ToolOperationContext.getStore()?.signal ?? extra.signal);
            }
        );
    register(
        "edit_canvas",
        "Start an authorized image edit from the real canvas selection through the existing KronOS ChatGPT/Codex account and its image model. No ComfyUI connection or API key needed. Exports images/drawings in their actual positions. Returns a running job ID; poll that exact ID with kronrender_job. No automatic fallback or canvas mutation.",
        {
            prompt: z.string().min(1).max(8000),
            nodeIds: z.array(z.string().min(1).max(256)).min(1).max(100).optional(),
            aspectRatio: z.enum(["1:1", "3:2", "2:3", "4:3", "3:4", "16:9", "9:16"]).optional(),
        }
    );
    register(
        "job",
        "Check this workspace's agent image edit. Completed jobs include the actual output image: inspect identity, glasses and requested changes before placing. Jobs remain available until app restart or cache eviction. Never resubmit while waiting.",
        { id },
        true
    );
    register(
        "place_on_canvas",
        "Place a completed, visually inspected agent-provider edit on the actual canvas as an undoable image frame. Preserves all original references. Then inspect and save with workspace_design_save.",
        {
            id,
            name: z.string().max(160).optional(),
            x: z.number().finite().optional(),
            y: z.number().finite().optional(),
            width: z.number().min(16).max(4096).optional(),
        }
    );
    register("cancel", "Cancel only the exact running agent-image job owned by this workspace.", { id });
}
