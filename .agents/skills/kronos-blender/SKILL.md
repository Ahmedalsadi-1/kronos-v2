---
name: kronos-blender
description: Control Blend, the existing Blender project inside the KronOS canvas using shared Blender tools, registered operators, and bpy Python. Available to KronOS Agent and KronOS Pi.
---

# Blend

Call this canvas tool and widget **Blend** in user-facing conversation, in both KronOS Agent and KronOS Pi. The existing `blender_` tool names and `kronos-blender` skill ID are internal compatibility identifiers.

Operate the Blender engine already owned by the current KronOS canvas. Its objects, selection and edits are shared with the user's live assets and controls. Do not launch, focus, or automate the standalone Blender app, create a second Blender session, or replace the canvas with a screenshot. This skill does not expand execution authority.

## Observe and target

Discover `blender_` tools with `tool_search` and request their exact schemas. In Pi, discover then invoke through `call_kronos_tool` when a tool is not directly exposed. Read this skill through `shared_skill_read` using its discovered ID.

1. Call `blender_status`. If not running, report that the canvas Blender project must be opened; never launch another instance as a fallback.
2. Read `blender_state` for current scene/workspace, window, area and region IDs, modes and settings. Read `blender_scene` for object IDs, session ID, transforms and evaluated geometry. For large scenes use a compact Python inspection instead of exporting every mesh.
3. Use exact observed IDs. Refresh after workspace changes, project loads, undo or editor changes. Never route a missing target to another workspace.

## Full-screen chat and media panel

Blend can also appear beside full-screen chat in the existing media panel. This is another presentation of the same owner-bound live project, not standalone Blender or a copied scene. Inspect the current presentation before choosing layout actions. `workspace_open_app` with view=`blenderproject` reuses an existing live Blend media tab when possible; a known visible canvas Blend block can be focused in chat with `workspace_focus_widget`. Do not switch back to canvas just to edit the model. Use the media toolbar's Frame action to fit the 3D view and Controls to open Project/Sections/Tools in its inspector. Selecting the asset opens its media controls while chat remains visible. Canvas x/y/width/height placement rules apply when placing an item on the canvas, not to a media panel's bounded viewport. Preserve the same native object/project identities when moving between presentations.

## Plan within the shared canvas

Blend lives on the **same spatial canvas** as the user's widgets, notes, drawings, images, designs, KronFlow and KronRender. Creating geometry inside bpy does not by itself place that asset usefully on the canvas. A complete asset task includes appropriate canvas placement and presentation unless the user asks only for a scene edit.

Before creating or placing assets:

1. Read `workspace_snapshot` for the owning workspace/tab, presentation, current camera and zoom, viewport, selection, blocks, worldbounds, visibility and canvas objects. Retain IDs and observation time; refresh the layout before a mutation if another agent, the camera, selection or document changed. A previous placement plan is not a reservation of that space. Distinguish the actual task owner from whatever window is in front. Inspect `workspace_design_editor_state` for the live Pen document's notes, drawings and design geometry when these are not covered by the workspace snapshot. Load `kronos-designer` and its installed execution guide before editing Pen content. An empty native canvasobjects list is not proof that Pen artwork or notes are absent. On an already-mounted KronOS v2 canvas, `workspace_design_editor_state` reads the existing document without leaving its chat/widget; legacy OS mode can open Design when needed, so do not invoke that fallback during background-only work. If app state lists only names without bounds/descendants, discover `workspace_design_read_skill` with name=execute and follow its authoritative scene API to inspect actual node/descendant world bounds. Do not invent a Pen API or treat the name-only result as a complete spatial inventory. The execute route can leave an active widget, so only use that inspection when the layout task permits it; during background-only work retain unknown geometry and defer collision certification. If the document cannot be read in place, keep its unknown geometry explicit.
2. Identify the user's intended working area or selected design. Preserve existing content and positions. Align new assets with nearby content and reading order, using an unoccupied region; expand the composition into free canvas space when needed. Do not cover notes, connectors, images, widget controls or neighboring work. Do not reorganize unrelated content to make room.
3. Choose size from the existing composition and the asset's purpose, aspect ratio, detail and current zoom. Aim for a legible on-screen footprint, with clear spacing comparable to surrounding content. For multiple requested assets, plan distinct rectangles together as one composition; independent agent plans can overlap. Commit placements serially with fresh geometry between edits. There is no universal fixed widget size. Convert desired CSS-pixel dimensions/gaps to canvas world units using the observed zoom, and compare all placement rectangles in the same world coordinate system. Do not treat camera x/y as a particular screen-to-world transform without checking its contract. Use returned worldbounds for placement whenever available.
4. Keep **Blender 3D units** separate from **canvas world coordinates** and **viewport CSS pixels**. Native object location/rotation/scale edits the model inside the shared project; `workspace_move_widget` and `workspace_resize_widget` place and size its canvas surface. Do not distort a model just to make its display fit. Inspect both the canvas surface and the rendered asset footprint, since frameless 3D content can extend beyond nominal surface bounds.

## Place and size actual live assets

Discover exact schemas for `workspace_open_app`/`create_block`, `set_block_meta`, `workspace_move_widget`, `workspace_resize_widget`, `workspace_focus_widget` and `workspace_screenshot` before using them. Read `wave-surface` through shared skills when layout semantics are unclear.

- Reuse the existing Blend scene surface when the user wants scene editing. For an asset requested as its own independently positioned canvas item, reuse an existing matching pinned surface, or create a `blenderproject` block and bind it to the observed native object. The supported string metadata keys are `blender:object` (exact name), `blender:objectid` (from `blender_scene`), `blender:sessionid` (the current scene session), `blender:title` and `frame:title`. Retain the `Blend` product label. Canvas rendering is the default; do not set native editor window/area/surface keys for a frameless 3D asset. Do not use a screenshot/image as a substitute for the live asset. Retain each returned block ID and complete its setup before creating another.
- Use `workspace_resize_widget` with measured world-space width/height and optionally x/y, or `workspace_move_widget` with world-space x/y. Respect tool minimum sizes; choose the final dimensions to suit the surrounding design. Preserve existing block metadata except the requested asset binding/title. Canvas placement must not create another Blender engine or another project.
- Check the native scene immediately before modifying it: scenes and active windows may change while other agents work. Target the intended scene explicitly and verify object membership. Never silently edit whichever scene became active. If the user needs assets from different scenes shown together, retain their existing memberships and obtain the task's authority before linking them into a shared scene; do not duplicate or move them accidentally.
- Re-read workspace and design bounds after placement. Verify no unintended overlap, readable label, usable controls, correct relative scale and no clipping of the rendered asset. When the user asks to see it, reveal/focus only the requested canvas item and frame it using the supported canvas controls. Otherwise preserve foreground work and camera. If another task owns the desktop, retain the asset and save evidence; do not fight its focus/zoom or report a visual check you could not perform.
- Save the live Pen document with `workspace_design_save` when its document/layout was edited. Distinguish this from saving the native .blend project. Retain native object + scene identity, canvas block ID, final world-space rectangle, observed camera/zoom and verification evidence in the handoff.

## Edit the shared project

- `blender_select_object`: select a known asset; retain the session ID to reject stale edits.
- `blender_transform_object`: 16 column-major matrix values in Blender Z-up coordinates; commit native undo once per finished manipulation.
- `blender_catalog`: paginate operators/panels/menus/tools/UI lists. Query `kind: "operator"` and its exact ID for RNA property definitions before `blender_operator`. Use `invoke: false` for direct execution with complete properties, or the default native invocation for interactive tools. Operators require an appropriate observed editor and mode; RUNNING_MODAL means interaction is still underway, not completion.
- `blender_control`: operate existing editor types, mode, workspace, scene, exposed space settings, toolbar tools, menus/panels and native input. Copy the operation schema; input coordinates x/y are normalized to the target region. Observe settings and modes rather than guessing valid enums.
- `blender_run_python`: access the full `bpy` data API and registered operators for mesh generation/editing, sculpt setup, curves, geometry/shader/compositor nodes, materials, textures, rigs, animation, simulation setup, lighting, cameras, project IO and rendering. Use it when typed operations cannot express the task. Keep work in this existing project. Assign a small JSON-serializable `result`; scripts have fresh namespaces and `bpy` is provided. Import standard libraries as needed. Use `bpy.context.temp_override` with observed native areas for context-sensitive operators.

Example compact inspection (no mutation):

```python
result = {"scene": bpy.context.scene.name,
          "objects": [{"name": o.name, "type": o.type} for o in bpy.context.scene.objects],
          "active": bpy.context.active_object.name if bpy.context.active_object else None}
```

Scripts run locally with Blender's permissions. Native undo covers supported scene mutations; it cannot undo saving, overwriting, exports or other filesystem side effects. Preserve the user's project and references. Error responses can mean partial changes; inspect before repair. A timeout does not stop a running Blender operation: never automatically replay a mutation. Prefer asynchronous native invoke for lengthy jobs, then inspect progress/results. Do not save or export to an invented path.

## Verify on the canvas

Re-read the scene or a compact Python summary after changes. Use `blender_frame` to inspect a native editor section and `workspace_screenshot` to verify the actual canvas presentation. The canvas geometry viewer approximates materials and has mesh/scene size limits; native rendering and editor sections provide the other views of the same project. A successful command is not proof of visual correctness or completion of a simulation/render. Report actual evidence and remaining limitations.
