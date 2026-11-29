import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import assert from "node:assert/strict";
import test from "node:test";
import { registerScene3dTools, setScene3dToolBridge } from "../src/scene3d-tools.js";
import { SharedSkillCatalog } from "../src/shared-skills.js";
import { isToolAllowedBySurfaceCapability } from "../src/surface-policy.js";
import { taskSkillGuidance } from "../src/task-skills.js";
import { kronTermToolFamily } from "../src/tool-families.js";

test("3D tools forward revision and request identity and keep generation distinct from monitoring", async () => {
    const server = new McpServer({ name: "scene-test", version: "1" });
    registerScene3dTools(server);
    const client = new Client({ name: "test", version: "1" });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await server.connect(a);
    await client.connect(b);
    const calls: { operation: string; input: Record<string, unknown> }[] = [];
    try {
        setScene3dToolBridge(undefined);
        assert.equal((await client.callTool({ name: "scene3d_tripo_status", arguments: {} })).isError, true);
        setScene3dToolBridge(async (operation, input) => {
            calls.push({ operation, input });
            return { taskId: "task-1", status: "running" };
        });
        const path = "/project/fox.kronos3d.json";
        await client.callTool({
            name: "scene3d_write",
            arguments: { path, revision: "rev1", document: { format: "kronos-scene-v1" } },
        });
        assert.deepEqual(calls.at(-1), {
            operation: "write",
            input: { path, revision: "rev1", document: { format: "kronos-scene-v1" } },
        });
        await client.callTool({
            name: "scene3d_tripo_generate",
            arguments: { path, requestId: "once", prompt: "fox" },
        });
        assert.equal(calls.at(-1)?.input.requestId, "once");
        await client.callTool({ name: "scene3d_tripo_task", arguments: { path, taskId: "task-1" } });
        assert.equal(calls.at(-1)?.operation, "tripo_task");
        const before = calls.length;
        assert.equal(
            (await client.callTool({ name: "scene3d_tripo_generate", arguments: { path, prompt: "fox" } })).isError,
            true
        );
        assert.equal(calls.length, before);
        const listed = (await client.listTools()).tools;
        assert.equal(listed.find((tool) => tool.name === "scene3d_tripo_task")?.annotations?.readOnlyHint, true);
        assert.equal(listed.find((tool) => tool.name === "scene3d_tripo_generate")?.annotations?.readOnlyHint, false);
    } finally {
        setScene3dToolBridge(undefined);
        await client.close();
        await server.close();
    }
});

test("3D scene tools retain local workspace and delegation boundaries", () => {
    assert.equal(kronTermToolFamily("scene3d_tripo_generate"), "canvas");
    assert.equal(isToolAllowedBySurfaceCapability("scene3d_read", { hostMode: "kronterm" } as any), true);
    for (const capability of [
        { hostMode: "web-fullscreen" },
        { delegationScope: "sandbox" },
        { delegationScope: "widgets" },
        { sandboxComputerId: "vm", sandboxComputerMode: "sandbox" },
    ]) {
        assert.equal(isToolAllowedBySurfaceCapability("scene3d_tripo_generate", capability as any), false);
    }
});

test("3D discovery points at its workflow and preserves Blend handoff guidance", () => {
    const names = ["scene3d_tripo_generate", "scene3d_blend_import", "blender_run_python", "unrelated_tool"];
    const routes = taskSkillGuidance("Three.js Tripo 3D modeling with Blend", names, new SharedSkillCatalog(""));
    const scene = routes.find((entry) => entry.topic === "kronos-3d");
    assert.deepEqual(scene?.availableTools, ["blender_run_python", "scene3d_blend_import", "scene3d_tripo_generate"]);
    const blend = routes.find((entry) => entry.topic === "kronos-blender");
    assert.ok(blend?.availableTools.includes("scene3d_blend_import"));
    assert.ok(!blend?.availableTools.includes("scene3d_tripo_generate"));
});
