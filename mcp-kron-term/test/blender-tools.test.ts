import assert from "node:assert/strict";
import test from "node:test";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { registerBlenderTools, setBlenderToolBridge } from "../src/blender-tools.js";
import { isToolAllowedBySurfaceCapability } from "../src/surface-policy.js";
import { kronTermToolFamily } from "../src/tool-families.js";

test("canvas Blender tools forward only existing-session operations and support Python/results/images", async () => {
    const server = new McpServer({ name: "blender-test", version: "1" });
    registerBlenderTools(server);
    const client = new Client({ name: "test", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    await client.connect(b);
    const calls: any[] = [];
    try {
        setBlenderToolBridge(undefined);
        assert.equal((await client.callTool({ name: "blender_status", arguments: {} })).isError, true);
        setBlenderToolBridge(async (operation, payload) => {
            calls.push({ operation, payload });
            if (operation === "frame") return { dataUrl: "data:image/png;base64,aGVsbG8=", width: 10 };
            if (operation === "run_python") return { ok: false, partialChangesPossible: true, error: "failed" };
            return { running: true };
        });
        const names = (await client.listTools()).tools.map(t => t.name);
        assert.equal(names.length, 10);
        assert.ok(!names.some(name => /start|launch|focus|detach|stop/.test(name)));
        await client.callTool({ name: "blender_operator", arguments: { id: "mesh.primitive_cube_add", windowId: "w", areaId: "a", properties: { size: 3 } } });
        assert.deepEqual(calls.pop(), { operation: "invoke_operator", payload: { id: "mesh.primitive_cube_add", windowId: "w", areaId: "a", properties: { size: 3 } } });
        const failure = await client.callTool({ name: "blender_run_python", arguments: { code: "result = 3" } });
        assert.equal(failure.isError, true);
        const frame = await client.callTool({ name: "blender_frame", arguments: { windowId: "w", areaId: "a" } });
        assert.equal((frame.content as any[])[1].type, "image");
        const before = calls.length;
        assert.equal((await client.callTool({ name: "blender_control", arguments: { operation: "start" } })).isError, true);
        assert.equal(calls.length, before);
        await client.callTool({ name: "blender_control", arguments: { operation: "set_mode", payload: { windowId: "w", areaId: "a", mode: "EDIT" } } });
        assert.equal(calls.at(-1).operation, "set_mode");
    } finally {
        setBlenderToolBridge(undefined);
        await client.close();
        await server.close();
    }
});

test("Blender stays local and is grouped with canvas tools", () => {
    assert.equal(kronTermToolFamily("blender_run_python"), "canvas");
    for (const capability of [{ hostMode: "web-fullscreen" }, { sandboxComputerId: "vm", sandboxComputerMode: "sandbox" }, { delegationScope: "widgets" }, { delegationScope: "sandbox" }]) {
        assert.equal(isToolAllowedBySurfaceCapability("blender_run_python", capability as any), false);
    }
    assert.equal(isToolAllowedBySurfaceCapability("blender_scene", { hostMode: "kronterm" } as any), true);
    const hybrid = { hostMode: "kronterm", sandboxComputerId: "vm", sandboxComputerMode: "hybrid" } as any;
    assert.equal(isToolAllowedBySurfaceCapability("blender_scene", hybrid), true);
    assert.equal(isToolAllowedBySurfaceCapability("blender_run_python", { ...hybrid, delegationScope: "inherit" }), true);
    assert.equal(isToolAllowedBySurfaceCapability("blender_run_python", { ...hybrid, delegationScope: "sandbox" }), false);
    assert.equal(isToolAllowedBySurfaceCapability("blender_run_python", { ...hybrid, delegationScope: "widgets" }), false);
});
