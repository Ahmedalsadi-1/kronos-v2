// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { ToolOperationContext } from "./tool-execution.js";

export type BlenderAgentOperation =
    | "status"
    | "state"
    | "scene"
    | "catalog"
    | "select_object"
    | "transform_object"
    | "invoke_operator"
    | "run_python"
    | "frame"
    | "input"
    | "set_editor"
    | "set_mode"
    | "set_workspace"
    | "set_scene"
    | "set_space"
    | "set_tool"
    | "open_ui"
    | "native_menu"
    | "resolve_section"
    | "native_windows"
    | "refresh_ui";
type BlenderBridge = (
    operation: BlenderAgentOperation,
    payload: Record<string, unknown>,
    signal?: AbortSignal
) => Promise<unknown>;
let bridge: BlenderBridge | undefined;
export function setBlenderToolBridge(value: BlenderBridge | undefined): void {
    bridge = value;
}

export function blenderToolResult(value: any): CallToolResult {
    if (typeof value?.dataUrl === "string") {
        const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(value.dataUrl);
        if (!match) throw new Error("Invalid Blender preview image");
        const { dataUrl, ...metadata } = value;
        return {
            content: [
                { type: "text", text: JSON.stringify(metadata) },
                { type: "image", mimeType: match[1], data: match[2] },
            ],
        };
    }
    return {
        ...(value?.ok === false ? { isError: true } : {}),
        content: [{ type: "text", text: JSON.stringify(value ?? null) }],
    };
}

export function registerBlenderTools(server: McpServer): void {
    const context = { windowId: z.string().optional(), areaId: z.string().optional(), regionId: z.string().optional() };
    const register = (
        name: string,
        operation: BlenderAgentOperation | undefined,
        description: string,
        schema: z.ZodRawShape,
        readOnly = false
    ) => {
        server.tool(
            `blender_${name}`,
            "Blend: " +
                description +
                " Controls only the existing Blender session inside this KronOS canvas; never launches or focuses the Blender app.",
            schema,
            { readOnlyHint: readOnly, destructiveHint: !readOnly, idempotentHint: readOnly },
            async (input: any, extra) => {
                if (!bridge)
                    return {
                        isError: true,
                        content: [
                            {
                                type: "text",
                                text: "Connect to the KronOS canvas runtime to control its Blender project.",
                            },
                        ],
                    };
                const signal = ToolOperationContext.getStore()?.signal ?? extra.signal;
                signal?.throwIfAborted();
                const { operation: selected, payload, ...fields } = input;
                return blenderToolResult(
                    await bridge(operation ?? selected, operation ? fields : (payload ?? {}), signal)
                );
            }
        );
    };
    register(
        "status",
        "status",
        "Check whether this canvas already owns a live Blender project. Does not start Blender.",
        {},
        true
    );
    register(
        "state",
        "state",
        "Inspect scenes, workspaces, native editor/region IDs, modes, settings and available tools. Refresh IDs after structural changes.",
        {},
        true
    );
    register(
        "scene",
        "scene",
        "Read the shared evaluated canvas scene, object IDs, transforms and geometry. Use Python for compact data-only inspections of complex scenes.",
        { windowId: context.windowId, knownGeometry: z.record(z.string()).optional() },
        true
    );
    register(
        "catalog",
        "catalog",
        "Discover actual registered Blender operators, panels, menus and tools. kind=operator with id returns exact RNA property schemas. Paginate; do not invent identifiers.",
        {
            kind: z.enum(["operators", "operator", "panels", "menus", "uilists", "tools", "native_menus"]),
            id: z.string().optional(),
            query: z.string().max(256).optional(),
            offset: z.number().int().min(0).optional(),
            limit: z.number().int().min(1).max(200).optional(),
            ...context,
        },
        true
    );
    register(
        "select_object",
        "select_object",
        "Select an object in the same native project and canvas. Copy objectId and sessionId from scene.",
        {
            objectId: z.string().optional(),
            name: z.string().optional(),
            sessionId: z.string().optional(),
            extend: z.boolean().optional(),
            selected: z.boolean().optional(),
            windowId: context.windowId,
        }
    );
    register(
        "transform_object",
        "transform_object",
        "Update a shared Blender object's world matrix (16 column-major values, Blender Z-up). commit defaults true and records native undo.",
        {
            objectId: z.string().optional(),
            name: z.string().optional(),
            sessionId: z.string().optional(),
            matrixWorld: z.array(z.number().finite()).length(16),
            commit: z.boolean().optional(),
            cancel: z.boolean().optional(),
            windowId: context.windowId,
        }
    );
    register(
        "operator",
        "invoke_operator",
        "Invoke a discovered Blender operator in an observed editor context. Read its RNA schema first. May return RUNNING_MODAL; inspect state/preview and provide native input rather than repeating the operator.",
        {
            ...context,
            id: z.string().min(1).max(256),
            properties: z.record(z.unknown()).optional(),
            invoke: z
                .boolean()
                .optional()
                .describe("false executes directly; true/default opens native modal UI when required"),
        }
    );
    register(
        "run_python",
        "run_python",
        "Execute Python with bpy in the existing canvas project for modeling, materials/nodes, rigging, animation, simulations, rendering and project IO. Assign JSON-serializable result for a compact response. Runs with Blender's local permissions, records native undo where supported; filesystem writes are not undoable. On errors changes may be partial. On timeout reobserve; never blindly retry.",
        { code: z.string().min(1).max(65536), windowId: context.windowId }
    );
    register("frame", "frame", "Preview an observed Blender editor section inside the canvas session.", context, true);
    register(
        "control",
        undefined,
        "Operate Blender editor sections, modes, tools, settings, menus or native input. Use IDs and settings from state/catalog. payload follows the existing canvas bridge: set_editor(type,uiType), set_mode(mode), set_workspace/set_scene(name), set_space(owner,property,value), set_tool/open_ui/native_menu(id; open_ui also kind), input(type,value,x,y,shift,ctrl,alt,oskey,unicode), resolve_section(sectionId,descriptor). Include observed windowId/areaId/regionId as required. No launch, detach, stop or external-app operations.",
        {
            operation: z.enum([
                "input",
                "set_editor",
                "set_mode",
                "set_workspace",
                "set_scene",
                "set_space",
                "set_tool",
                "open_ui",
                "native_menu",
                "resolve_section",
                "native_windows",
                "refresh_ui",
            ]),
            payload: z.record(z.unknown()).optional(),
        }
    );
}
