---
name: kronos-designer
description: Create and edit the live KronOS Designer Pen document using its installed execution skill, repair failed edits, inspect the result and save.
---

# Designer

Discover `workspace_design_` tools and their schemas using `tool_search` (`kronterm_tool_search` in KronOS Agent). Pi can call these directly when supplied, otherwise through `call_kronos_tool` with exact names and arguments.

The live Pen editor and retained native OS canvas layers are separate documents. Default Designer tasks target the live editor. `workspace_design_layers`, `workspace_design_create_layer` and `workspace_design_update_layer` operate retained OS layers only. Never use them as a fallback for a failed Pen edit. Native Canvas layout, rails and controls remain unchanged unless explicitly requested.

## Live editing

1. Call `workspace_design_editor_state` to observe the document, selection and installed editor state. It can open Design with a blank document when needed; an imported .pen file is not a prerequisite. Preserve unrelated content and work in the requested selection or document.
2. Call `workspace_design_read_skill` with name=execute **before writing scripts**. Use name=index to discover other installed skills and read those relevant to the requested design. The returned API is authoritative for this editor version. Do not use a remembered Figma/Pen API or substitute host-shell JavaScript.
3. Use the user's brief and references to choose the intended edit. Call `workspace_design_execute` with code and an optional short description, following the installed skill's exact document API.
4. If execute returns a failed editId, repair using that editId and ordered edits containing exact find/replace text (optional all). Omit code for repairs. Do not send code together with edits or blindly repeat a partially applied script. Reinspect state after an interruption before choosing a repair.
5. Observe `workspace_design_editor_state` and `workspace_screenshot` after editing. Inspect both document structure and the rendered design: requested content, size, alignment, clipping, typography and selection scope. A successful script response is not visual verification.
6. Call `workspace_design_save`, then inspect confirmation/state. This saves local Design storage; it does not publish, export or deploy. Discover a real export tool before promising a file.

For retained OS layer tasks, read current layers, retain exact layerId and use world coordinates from the current workspace. Omitted update properties keep their values. Verify the specific layer after mutation.

Retain owner, document identity when supplied, edited selection/IDs, repair editId if unresolved, save status and visual evidence. For assets rendered elsewhere, use a verified render output and an installed supported import API; never assume an image reference is already inserted.


## Blend in a shared composition

Blend assets share the canvas with Pen notes, images, shapes and live widgets. For a composition involving Blend, also read `kronos-blender`. Inspect both Pen geometry and workspace widget worldbounds before choosing placement; an empty native layer list does not mean the Pen document is empty. Keep native 3D transforms separate from canvas position and dimensions. Preserve neighbors, match the composition's scale/spacing and verify rendered bounds rather than assuming a transparent surface's nominal rectangle contains the entire asset.
