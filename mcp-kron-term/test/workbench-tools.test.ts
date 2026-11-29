import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { nativeToolManifest } from "../src/index.ts";
import { SharedSkillCatalog } from "../src/shared-skills.ts";
import { isToolAllowedBySurfaceCapability } from "../src/surface-policy.ts";
import { registerWorkbenchTools, setWorkbenchToolBridge } from "../src/workbench-tools.ts";

afterEach(() => setWorkbenchToolBridge(undefined));
function tools() {
    const registry = new Map<string, { schema: any; handler: (args: any) => Promise<any> }>();
    registerWorkbenchTools({
        registerTool(name: string, schema: any, handler: any) {
            registry.set(name, { schema, handler });
        },
    } as any);
    return registry;
}

test("workspace tools are discoverable in the shared native manifest with their actual schemas", () => {
    const manifest = nativeToolManifest(() => true);
    for (const [name, { schema }] of tools()) {
        const registered = manifest.find((tool) => tool.name === name);
        assert.ok(registered, name);
        assert.equal(registered.annotations?.readOnlyHint, schema.annotations.readOnlyHint);
        assert.ok(registered.inputSchema);
    }
    const query = tools().get("workbench_query")!;
    assert.throws(() => z.object(query.schema.inputSchema).parse({ collection: "passwords" }));
    assert.throws(() => z.object(query.schema.inputSchema).parse({ collection: "tasks", limit: 500 }));
    const write = tools().get("workbench_google_write")!;
    assert.throws(() => z.object(write.schema.inputSchema).parse({ operation: "connect", parameters: {} }));
});

test("tools use the shared bridge and report failures without accepted-as-success results", async () => {
    const calls: unknown[] = [];
    setWorkbenchToolBridge(async (input) => {
        calls.push(input);
        return { saved: true, id: input.id };
    });
    const result = await tools()
        .get("workbench_save")!
        .handler({ collection: "tasks", id: "stable", fields: { title: "Review" } });
    assert.deepEqual(calls, [{ action: "save", collection: "tasks", id: "stable", fields: { title: "Review" } }]);
    assert.equal(JSON.parse(result.content[0].text).saved, true);
    setWorkbenchToolBridge(async () => {
        throw new Error("Record changed");
    });
    const failure = await tools()
        .get("workbench_delete")!
        .handler({ collection: "tasks", id: "stable", expectedUpdatedAt: "old" });
    assert.equal(failure.isError, true);
    assert.match(failure.content[0].text, /Record changed/);
});

test("restricted delegates and web surfaces do not gain workspace service authority", () => {
    for (const name of tools().keys()) {
        assert.equal(isToolAllowedBySurfaceCapability(name, { delegationScope: "sandbox" } as any), false);
        assert.equal(isToolAllowedBySurfaceCapability(name, { delegationScope: "widgets" } as any), false);
        assert.equal(
            isToolAllowedBySurfaceCapability(name, {
                sandboxComputerId: "guest",
                sandboxComputerMode: "sandbox",
            } as any),
            false
        );
        assert.equal(isToolAllowedBySurfaceCapability(name, { hostMode: "web-fullscreen" } as any), false);
    }
});

test("both agents can discover the packaged app workflow skill by its returned ID", () => {
    const catalog = new SharedSkillCatalog(fileURLToPath(new URL("../../.agents/skills", import.meta.url)));
    const skill = catalog.list("kronos-workspace-apps").find((skill) => skill.name === "kronos-workspace-apps");
    assert.ok(skill);
    const loaded = catalog.read(skill.id);
    assert.match(loaded.content, /workbench_google_write/);
    assert.match(loaded.content, /expectedUpdatedAt/);
    assert.match(loaded.content, /coding-only Pi delegate/);
});

test("removed integrations are absent from the agent tool registry and engine schema", async () => {
    const registry = tools();
    const calls: unknown[] = [];
    setWorkbenchToolBridge(async (input) => {
        calls.push(input);
        return { saved: true };
    });
    for (const name of [
        "workbench_campaign_list",
        "workbench_campaign_save",
        "workbench_campaign_delete",
        "workbench_environment_inspect",
        "workbench_environment_container",
    ])
        assert.equal(registry.has(name), false);
    for (const name of [
        "workbench_managed_app",
        "workbench_managed_frame",
        "workbench_managed_input",
        "workbench_freecad_tools",
        "workbench_freecad_command",
        "workbench_freecad_workbench",
    ])
        assert.equal(registry.has(name), false);
    assert.deepEqual(calls, []);
});
