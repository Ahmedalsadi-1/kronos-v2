// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ToolOperationContext } from "./tool-execution.js";

export type Scene3dAgentOperation =
    "read" | "write" | "tripo_status" | "tripo_generate" | "tripo_task" | "tripo_import" | "blend_import";
type Scene3dBridge = (
    operation: Scene3dAgentOperation,
    payload: Record<string, unknown>,
    signal?: AbortSignal
) => Promise<unknown>;
let bridge: Scene3dBridge | undefined;

export function setScene3dToolBridge(value: Scene3dBridge | undefined): void {
    bridge = value;
}

export function registerScene3dTools(server: McpServer): void {
    const path = z.string().min(1).max(4096).describe("Absolute local .kronos3d.json project path.");
    const taskId = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
    const register = (
        operation: Scene3dAgentOperation,
        description: string,
        schema: z.ZodRawShape,
        readOnly = false
    ) => {
        server.tool(
            `scene3d_${operation}`,
            description + " Operates only the owning local KronOS workspace. Discover and read kronos-3d first.",
            schema,
            { readOnlyHint: readOnly, destructiveHint: !readOnly, idempotentHint: readOnly },
            async (input: Record<string, unknown>, extra) => {
                if (!bridge) {
                    return {
                        isError: true,
                        content: [
                            { type: "text", text: "Connect to the owning KronOS desktop to use 3D scene tools." },
                        ],
                    };
                }
                const signal = ToolOperationContext.getStore()?.signal ?? extra.signal;
                signal?.throwIfAborted();
                const value = await bridge(operation, input, signal);
                return {
                    content: [{ type: "text", text: JSON.stringify(value ?? null) }],
                };
            }
        );
    };
    register(
        "read",
        "Read the editable Three.js scene document and current revision before changing it.",
        { path },
        true
    );
    register(
        "write",
        "Create or update a declarative Three.js scene. Preserve stable node IDs and pass the read revision when updating. The media panel and canvas open this same file. JavaScript is never evaluated from this document.",
        { path, document: z.record(z.unknown()), revision: z.string().max(128).optional() }
    );
    register(
        "tripo_status",
        "Check whether the host has Tripo credentials configured; never returns the key.",
        {},
        true
    );
    register(
        "tripo_generate",
        "Submit one Tripo API generation task after the user has requested generation. This spends Tripo credits. Choose text or a public image URL, preserve requestId for retries, then monitor tripo_task rather than resubmitting.",
        {
            path,
            requestId: z.string().min(1).max(128),
            prompt: z.string().min(1).max(1024).optional(),
            imageUrl: z.string().url().max(8192).optional(),
            model: z.enum(["v3.1-20260211", "v3.0-20250812", "P1-20260311", "P2-20260801"]).optional(),
            texture: z.boolean().optional(),
            faceLimit: z.number().int().min(500).max(50000).optional(),
        }
    );
    register(
        "tripo_task",
        "Inspect the existing owner-bound Tripo task and progress without submitting another task.",
        { path, taskId },
        true
    );
    register(
        "tripo_import",
        "Download the successful Tripo task as a local GLB alongside the project. Use its returned local path in a model node, preserving source attribution.",
        { path, taskId }
    );
    register(
        "blend_import",
        "Import a local project GLB into the existing owner-bound Blend project for native modeling. Does not launch Blender or replace the current project.",
        { path, modelPath: z.string().min(1).max(4096) }
    );
}
