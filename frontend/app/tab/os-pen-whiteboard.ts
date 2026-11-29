// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { WorkspaceSurfaceControlInput } from "./workspace-surface-runtime";

const Marker = "KRONOS_WHITEBOARD_RESULT=";
const NoteColors = { amber: "#FEE484", blue: "#DCEBFF", green: "#DCF5DC", rose: "#FFDCE5", slate: "#E2E8F0" };
type Execute = (code: string) => Promise<any>;
class PenWhiteboardRejected extends Error {}

function readResult(result: any): any {
    const text = (result?.content ?? [])
        .filter((item) => item.type === "text")
        .map((item) => item.text)
        .join("\n");
    if (result?.isError) throw new PenWhiteboardRejected(text || "Pen whiteboard operation failed.");
    const line = text.split("\n").find((line) => line.includes(Marker));
    if (!line) throw new Error("The Pen whiteboard returned no verified result.");
    return JSON.parse(line.slice(line.indexOf(Marker) + Marker.length));
}

export async function controlPenWhiteboard(input: WorkspaceSurfaceControlInput, execute: Execute) {
    if (!["add_note", "update_object", "delete_object"].includes(input.action))
        return { success: false, message: "Unsupported Pen whiteboard operation." };
    const patch = Object.fromEntries(
        Object.entries({
            x: input.x,
            y: input.y,
            width: input.width,
            height: input.height,
            content: input.text,
            color: input.color == null ? undefined : NoteColors[input.color],
        }).filter(([, value]) => value != null)
    );
    let code: string;
    if (input.action === "add_note") {
        code = `const props = ${JSON.stringify({ type: "note", name: "Whiteboard note", width: 240, height: 180, content: "New note", ...patch })};
const origin = FindEmptySpace({width: props.width, height: props.height});
const id = Insert(document, {...origin, ...props});
Print(${JSON.stringify(Marker)} + JSON.stringify({objectId: id, object: Get(id, {depth: 0})}));`;
    } else {
        code = `const id = ${JSON.stringify(input.objectid)};
const note = Get(id, {depth: 0});
if (!note || note.type !== "note" || note.metadata?.type === "widget") throw new Error("Pen whiteboard note not found.");
${input.action === "delete_object" ? "Delete(id);" : `Update(id, ${JSON.stringify(patch)});`}
Print(${JSON.stringify(Marker)} + JSON.stringify({objectId: id, ${input.action === "delete_object" ? "deleted: true" : "object: Get(id, {depth: 0})"}}));`;
    }
    try {
        return { success: true, message: JSON.stringify(readResult(await execute(code))) };
    } catch (error) {
        if (error instanceof PenWhiteboardRejected) return { success: false, message: error.message };
        throw error;
    }
}

export async function readPenWhiteboard(execute: Execute) {
    const result = readResult(
        await execute(`const notes = [];
let truncated = false;
Get((n, c) => {
    if (n.metadata?.type === "widget") { c.skipChildren(); return; }
    if (n.type !== "note") return;
    if (notes.length >= 500) { truncated = true; return; }
    notes.push({id: n.id, kind: "note", source: "pen", name: n.name, text: n.content, color: n.color,
        ...c.bounds, parentId: c.parentCtx?.node.id,
        boundsSpace: c.parentCtx && c.parentCtx.node.id !== document ? "parent" : "world"});
});
Print(${JSON.stringify(Marker)} + JSON.stringify({objects: notes, coverage: {penNotes: truncated ? "truncated" : "complete", penDesign: "use workspace_design_editor_state"}}));`)
    );
    if (!Array.isArray(result.objects)) throw new Error("Invalid Pen whiteboard inventory.");
    return result as { objects: Record<string, unknown>[]; coverage: Record<string, unknown> };
}
