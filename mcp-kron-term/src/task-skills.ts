// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { SharedSkillCatalog } from "./shared-skills.js";

const TaskSkillRoutes = [
    {
        skill: "kronos-computer-use",
        match: /\b(computer|desktop|native|macos|calculator|open-computer-use)(?:_|\b)/i,
        tools: /^kron_computer_(?!local_model_|choose_local_)/,
    },
    { skill: "kronos-blender", match: /\b(blend|blender|bpy)(?:_|\b)/i, tools: /^(blender_|scene3d_blend_import$|workspace_snapshot$|workspace_move_widget$|workspace_resize_widget$|workspace_focus_widget$|workspace_screenshot$|workspace_open_app$|create_block$|set_block_meta$|workspace_design_editor_state$|workspace_design_read_skill$|workspace_design_execute$|workspace_design_save$)/ },
    {
        skill: "kronos-3d",
        match: /\b(scene3d|three\.js|threejs|tripo|3d|modeling)(?:_|\b)/i,
        tools: /^(scene3d_|blender_|workspace_snapshot$|workspace_open_app$|workspace_focus_widget$|create_block$|set_block_meta$)/,
    },
    { skill: "kronos-kronflow", match: /\b(kronflow|n8n)(?:_|\b)/i, tools: /^n8n_/ },
    { skill: "kronos-render", match: /\b(kronrender|comfyui|render|rendering)(?:_|\b)/i, tools: /^comfyui_/ },
    { skill: "kronos-designer", match: /\b(designer|design|pen)(?:_|\b)/i, tools: /^workspace_design_/ },
    { skill: "kronos-macro", match: /\b(macro|workflow)(?:_|\b)/i, tools: /^workflow_/ },
    { skill: "kronos-browser", match: /\b(browser|web|website)(?:_|\b)/i, tools: /^(browser_|widget_)/ },
    {
        skill: "kronos-workspace-apps",
        match: /\b(workbench|mail|calendar|crm|spreadsheet|booking|routines)(?:_|\b)/i,
        tools: /^workbench_/,
    },
    {
        skill: "kronterm-tool-workflows",
        match: /\b(terminal|file|lsp|native|computer|sandbox|device)(?:_|\b)/i,
        tools: /^(terminal_|file_|lsp_|kron_computer_|sandbox_|device_|linux_desktop_)/,
    },
] as const;

export function taskSkillGuidance(query: string, names: readonly string[], catalog: SharedSkillCatalog) {
    const routes = TaskSkillRoutes.filter((route) => route.match.test(query)).filter(
        (route) =>
            route.skill !== "kronos-macro" ||
            /\bmacro\b/i.test(query) ||
            !/\b(kronflow|n8n|comfyui|kronrender)(?:_|\b)/i.test(query)
    );
    if (!routes.length) return [];
    const skills = catalog.list();
    return routes.map((route) => ({
        topic: route.skill,
        skills: skills.filter((skill) => skill.name === route.skill),
        availableTools: names.filter((name) => route.tools.test(name)).sort(),
        readiness: "not_probed",
        instruction:
            "Read the matching exact skill ID with shared_skill_read before acting. Request includeSchemas for the tools you need. If no skill or tools are listed, report the missing capability; do not invent an API. Skills do not expand execution authority.",
    }));
}
