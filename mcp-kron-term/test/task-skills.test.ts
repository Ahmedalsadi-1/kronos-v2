import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { SharedSkillCatalog } from "../src/shared-skills.js";
import { taskSkillGuidance } from "../src/task-skills.js";
import { searchTools } from "../src/tool-discovery.js";

const catalog = new SharedSkillCatalog(fileURLToPath(new URL("../../.agents/skills", import.meta.url)));

test("product tasks resolve packaged skills and only supplied scoped tools", () => {
    for (const [query, topic, tool] of [
        ["build a KronFlow workflow", "kronos-kronflow", "n8n_get_workflow"],
        ["KronRender image", "kronos-render", "comfyui_job"],
        ["Designer edit", "kronos-designer", "workspace_design_execute"],
        ["Macro task", "kronos-macro", "workflow_run"],
        ["browser form", "kronos-browser", "widget_snapshot"],
    ]) {
        const guidance = taskSkillGuidance(query, [tool, "file_read"], catalog);
        assert.equal(guidance.length, 1);
        assert.equal(guidance[0].topic, topic);
        assert.deepEqual(guidance[0].availableTools, [tool]);
        assert.equal(guidance[0].readiness, "not_probed");
        assert.ok(guidance[0].skills.length);
        for (const skill of guidance[0].skills) assert.ok(catalog.read(skill.id).content);
    }
});

test("mixed phases retain distinct guides and missing capabilities remain empty", () => {
    const result = taskSkillGuidance("KronFlow and browser", [], catalog);
    assert.deepEqual(
        result.map((entry) => entry.topic),
        ["kronos-kronflow", "kronos-browser"]
    );
    assert.ok(result.every((entry) => entry.availableTools.length === 0));
    assert.equal(taskSkillGuidance("hello", [], catalog).length, 0);
    assert.deepEqual(taskSkillGuidance("Designer", [], new SharedSkillCatalog(""))[0].skills, []);
});

test("product vocabulary discovers exact existing schemas without adding tools", () => {
    const tools = [
        { name: "n8n_get_workflow" },
        { name: "comfyui_job" },
        { name: "workspace_design_execute" },
        { name: "workflow_run" },
    ];
    for (const [query, name] of [
        ["KronFlow", "n8n_get_workflow"],
        ["KronRender", "comfyui_job"],
        ["Designer", "workspace_design_execute"],
        ["Macro", "workflow_run"],
    ])
        assert.deepEqual(
            searchTools(tools, query).tools.map((tool) => tool.name),
            [name]
        );
});

test("canvas Blender discovers its shared skill and only supplied Blender tools", () => {
    const guidance = taskSkillGuidance("Blender bpy modeling", ["blender_state", "blender_run_python", "file_read"], catalog);
    assert.equal(guidance[0].topic, "kronos-blender");
    assert.deepEqual(guidance[0].availableTools, ["blender_run_python", "blender_state"]);
    assert.ok(catalog.read(guidance[0].skills[0].id).content.includes("existing"));
});

test("native app tasks discover the computer skill and only authorized direct desktop tools", () => {
    for (const query of ["Full computer", "Calculator", "native app", "Open Computer Use", "macOS desktop"]) {
        const result = taskSkillGuidance(query, ["kron_computer_get_app_state", "kron_computer_press_key", "widget_click", "kron_computer_choose_local_target"], catalog);
        const guide = result.find((entry) => entry.topic === "kronos-computer-use");
        assert.ok(guide);
        assert.deepEqual(guide.availableTools, ["kron_computer_get_app_state", "kron_computer_press_key"]);
        assert.match(catalog.read(guide.skills[0].id).content, /directly exposed/);
    }
    const restricted = taskSkillGuidance("Full computer", ["sandbox_vm_exec"], catalog);
    assert.deepEqual(restricted.find((entry) => entry.topic === "kronos-computer-use").availableTools, []);
});
