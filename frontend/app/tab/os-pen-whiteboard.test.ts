// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { expect, test, vi } from "vitest";
import { controlPenWhiteboard, readPenWhiteboard } from "./os-pen-whiteboard";
import { validateOSSurfaceControl } from "./os-surface-control";
import { makeInitialOSModeState } from "./os-workspace-model";

function editor() {
    const nodes = new Map<string, any>();
    const execute = vi.fn(async (code: string) => {
        const output: string[] = [];
        const get = (target: string | ((node: any, context: any) => void)) => {
            if (typeof target === "function") {
                for (const node of nodes.values())
                    target(structuredClone(node), {
                        bounds: { x: node.x, y: node.y, width: node.width, height: node.height },
                        skipChildren() {},
                    });
                return;
            }
            return nodes.has(target) ? structuredClone(nodes.get(target)) : undefined;
        };
        try {
            new Function("document", "Insert", "Get", "Update", "Delete", "FindEmptySpace", "Print", code)(
                "document",
                (_parent, props) => {
                    const id = `pen-${nodes.size + 1}`;
                    nodes.set(id, { ...props, id });
                    return id;
                },
                get,
                (id, patch) => nodes.set(id, { ...nodes.get(id), ...patch }),
                (id) => nodes.delete(id),
                () => ({ x: 400, y: 300 }),
                (value) => output.push(String(value))
            );
            return { content: [{ type: "text", text: output.join("\n") }] };
        } catch (error) {
            return { isError: true, content: [{ type: "text", text: error.message }] };
        }
    });
    return { nodes, execute };
}

test("a Pen-created note can be inventoried, updated and deleted with the same ID", async () => {
    const { nodes, execute } = editor();
    const retained = makeInitialOSModeState({ oid: "tab", blockids: [], meta: {} } as Tab, []);
    const created = await controlPenWhiteboard({ action: "add_note", text: "original", x: 0, y: 0 }, execute);
    const id = JSON.parse(created.message).objectId;
    expect(retained.objects).toEqual([]);
    expect(nodes.get(id)).toMatchObject({ content: "original", x: 0, y: 0 });
    expect((await readPenWhiteboard(execute)).objects).toContainEqual(
        expect.objectContaining({ id, text: "original" })
    );
    const input = { action: "update_object" as const, objectid: id, text: "updated", color: "blue", width: 300 };
    expect(validateOSSurfaceControl(retained, input, true)).toBeUndefined();
    expect((await controlPenWhiteboard(input, execute)).success).toBe(true);
    expect(nodes.get(id)).toMatchObject({ content: "updated", width: 300, color: "#DCEBFF" });
    expect((await readPenWhiteboard(execute)).objects[0]).toMatchObject({ id, text: "updated" });
    expect((await controlPenWhiteboard({ action: "delete_object", objectid: id }, execute)).success).toBe(true);
    expect(nodes.has(id)).toBe(false);
    expect((await readPenWhiteboard(execute)).objects).toEqual([]);
});

test("missing IDs and widget frames are rejected without mutating the Pen document", async () => {
    const { nodes, execute } = editor();
    nodes.set("widget", { id: "widget", type: "note", metadata: { type: "widget" }, content: "owned" });
    for (const id of ["missing", "widget"]) {
        expect((await controlPenWhiteboard({ action: "delete_object", objectid: id }, execute)).success).toBe(false);
    }
    expect(nodes.get("widget").content).toBe("owned");
});

test("editor failures preserve the failure instead of reporting an empty successful inventory", async () => {
    const execute = vi.fn(async () => ({ isError: true, content: [{ type: "text", text: "editor unavailable" }] }));
    await expect(readPenWhiteboard(execute)).rejects.toThrow("editor unavailable");
    expect(execute).toHaveBeenCalledOnce();
});

test("a lost mutation response remains uncertain and is never replayed", async () => {
    const execute = vi.fn(async () => {
        throw new Error("connection lost after dispatch");
    });
    await expect(controlPenWhiteboard({ action: "add_note", text: "possibly created" }, execute)).rejects.toThrow(
        "connection lost after dispatch"
    );
    expect(execute).toHaveBeenCalledOnce();
});
