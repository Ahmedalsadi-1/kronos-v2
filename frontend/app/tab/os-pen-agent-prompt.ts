// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import type { PenMobileSelection } from "./os-pen-chat-dock-model";

function count(value: unknown, max: number) {
    return typeof value === "number" && Number.isInteger(value) ? Math.max(1, Math.min(value, max)) : 1;
}

export function readPenRenderSettings(options: unknown) {
    const value = options && typeof options === "object" ? (options as Record<string, unknown>).render : null;
    if (!value || typeof value !== "object") return null;
    const render = value as Record<string, unknown>;
    const nodeIds = Array.isArray(render.nodeIds)
        ? render.nodeIds
              .filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 256)
              .slice(0, 100)
        : [];
    return {
        nodeIds,
        aspectRatio: ["Auto", "1:1", "4:3", "3:4", "16:9", "9:16"].includes(String(render.aspectRatio))
            ? String(render.aspectRatio)
            : "Auto",
        quantity: count(render.generationQuantity, 30),
        action: ["generate", "edit", "workflow", "reference"].includes(String(render.action))
            ? String(render.action)
            : "reference",
    };
}

export function readPenRunSettings(options: unknown) {
    const run = (options && typeof options === "object" ? options : {}) as Record<string, unknown>;
    return {
        agents: count(run.agentCount, 5),
        designs: count(run.designCount, 6),
        parallelMode: run.parallelMode === "side-by-side" ? "side-by-side" : "split",
        iterateMode: run.iterateMode === "style" || run.iterateMode === "creative" ? run.iterateMode : "layout",
    };
}

export function preparePenPiPrompt(prompt: string, options: unknown): string {
    const render = readPenRenderSettings(options);
    if (!render) return prompt.trim().slice(0, 4000);
    const context = `Canvas render context: ${JSON.stringify(render)}. Discover kronrender_ and comfyui_ schemas with tool_search and call them with call_kronos_tool. Read kronos-render. For an edit through the KronOS agent account, use kronrender_edit_canvas, poll kronrender_job, inspect its image, then kronrender_place_on_canvas and save. This route needs no ComfyUI. Follow the user’s provider choice; never switch providers after a failure. For an explicit ComfyUI workflow: For an authorized render, use comfyui_prepare_canvas with these nodeIds to inspect/upload the composition; use its inputImage in a compatible observed workflow with comfyui_submit. Poll comfyui_job, inspect comfyui_image, then comfyui_place_on_canvas and workspace_design_save. Respect aspectRatio and quantity independently of agents/variations. Add-to-chat references alone do not authorize generation. Report missing workflows/models; do not substitute Pen cloud generation.`;
    const text = context + "\n\nUser request:\n" + prompt.trim();
    if (text.length > 4000) throw new Error("Shorten this Pi canvas request to fit its 4,000-character prompt limit.");
    return text;
}

export function preparePenAgentPrompt(
    prompt: string,
    options: unknown,
    mobile?: PenMobileSelection,
    fullChat = false,
    design = 1,
    voice = false
): string {
    const run = (options && typeof options === "object" ? options : {}) as Record<string, unknown>;
    const { agents, designs, parallelMode, iterateMode } = readPenRunSettings(run);
    const render = !fullChat && readPenRenderSettings(options);
    const skills = Array.isArray(run.skillNames)
        ? run.skillNames
              .filter((name): name is string => typeof name === "string" && /^[\w-]{1,64}$/.test(name))
              .slice(0, 8)
        : [];
    return [
        "You are the main agent. For local coding tasks with a known absolute project directory, call delegate_pi_coding directly with the task, directory and verification command before inspecting or editing files. Review Pi’s result and reply yourself. Look up workspace state only if needed. Handle workspace controls and ordinary conversation yourself.",
        fullChat
            ? "The user is in KronOS full chat. Use workspace_snapshot to identify right-side tabs and workspace_focus_widget to select a tab in the background. Use coding tools normally. Completed file writes and patches prepare background previews. For files created through the terminal, use workspace_open_file with an absolute path. Set reveal=true on workspace_focus_widget or workspace_open_file only if the user explicitly requests that you show the side panel."
            : "The user is chatting from the live Pen canvas in KronOS. For design edits, inspect workspace_design_editor_state and read the execute skill with workspace_design_read_skill before using workspace_design_execute. Verify the edits and save with workspace_design_save. Use coding tools for project files and the existing KronOS workspace tools for live canvas widgets.",
        "For workspace app requests, discover workbench_ tools and load the kronos-workspace-apps shared skill. Use the same records as the app UI; keep Google account grants and user action authorization separate.",
        "For multi-step work, use the todo tool to show the plan and update each item as its status changes.",
        !fullChat &&
            "For image generation or reference-based asset editing, discover kronrender_ and comfyui_ tools and read the kronos-render skill. Natural-language image edits can use kronrender_edit_canvas through the existing KronOS ChatGPT/Codex account, without ComfyUI. Follow the user’s provider choice; never silently switch after failure. Use comfyui_ for explicit ComfyUI workflows. Use KronRender rather than Pen cloud image generation. Both KronOS Agent and Pi can prepare the selected composition with comfyui_prepare_canvas and place verified job outputs with comfyui_place_on_canvas. Keep vector/document edits on the existing workspace_design_ tools.",
        render &&
            `Canvas render request: ${JSON.stringify(render)}. ${render.action === "reference" ? "The selection is context; render only when the user requests it." : "The user has prepared a render or edit request; wait for their submitted instruction before rendering."} For an agent-account edit use kronrender_edit_canvas with these nodeIds, poll kronrender_job, inspect the returned image, then kronrender_place_on_canvas and save; this needs no ComfyUI. For an explicit ComfyUI workflow, discover comfyui_ tools using kronterm_tool_search or tool_search; Pi can use call_kronos_tool with the exact tool names and arguments. For an authorized render, use comfyui_prepare_canvas with these nodeIds (or the current selection if none) to inspect and upload the real composition. Its inputImage is the exact reference for a compatible KronRender API workflow. Read the kronos-render skill, inspect comfyui_status, use an observed workflow and installed models, and never invent node inputs or claim that drawn arrows execute a workflow. Produce ${render.quantity} assets at aspect ratio ${render.aspectRatio}, independently of agent count and design variations, when rendering is requested. Submit with comfyui_submit, poll comfyui_job, inspect comfyui_image, and use comfyui_place_on_canvas for each verified output; then inspect and save the canvas. If a compatible workflow or model is unavailable, report what is missing. Do not substitute Pen cloud generation.`,
        voice &&
            "This is a live voice conversation. Answer greetings and simple questions immediately in short, natural sentences. Use tools when the request requires workspace action or verified information. Keep spoken progress updates brief.",
        agents > 1 &&
            (parallelMode === "side-by-side"
                ? `Build ${agents} independent versions of the same task. Use one inline delegate_task batch with ${agents - 1} workers for independent proposals and develop one yourself. Integrate each proposal as a separate, named deliverable.`
                : `Divide the task among up to ${agents} agents including yourself. Use one inline delegate_task batch with up to ${agents - 1} workers for independent subtasks and integrate their results.`),
        agents > 1 &&
            "Use the active KronOS Agent delegation scope and verify tool availability. Give each worker a distinct goal and success check. Keep edits to shared documents and control of a shared computer with the parent. If delegation is unavailable, report the harness error and continue with the work you can perform.",
        designs > 1 &&
            `This is design pass ${design} of ${designs}. Complete only this pass. ${
                design === 1
                    ? "Establish the first design."
                    : `Review the preceding work and create a distinct variation, varying the ${iterateMode}.`
            } Preserve all earlier deliverables and give the output of this pass a distinct name.`,
        !fullChat &&
            skills.length > 0 &&
            `Selected Pen skills: ${skills.join(", ")}. Discover their available names with workspace_design_read_skill (index) and read the matching bundled skills before use.`,
        mobile &&
            (mobile.targetId
                ? `Active HomeChat mobile widget (device metadata): ${JSON.stringify(mobile)}. For operations on this widget, use only its exact targetId. Read the selected-widget workflow in kronterm-phone-control. Use device_observe, inspect the requested point with device_pick_element, and when asked to tap use device_step with that observation. Compare the before and after images and report the visible change. Respect automationPaused and never substitute another device.`
                : `The active ${mobile.platform} widget has no verified device binding. If asked to operate on it, report that it is unavailable and do not infer a replacement.`),
        `User request:\n${prompt}`,
    ]
        .filter(Boolean)
        .join("\n\n");
}
