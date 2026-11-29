---
name: kronos-3d
description: Create editable Three.js scene projects, generate Tripo assets, and hand off GLBs to the existing owner-bound Blend project in KronOS.
---

# Editable 3D scenes

Use the existing KronOS media/file preview and canvas blocks. Preserve their chat, sidebar, tabs, tool rail and canvas movement controls. Never recreate the app shell to present a preview.

Discover `scene3d_` tools and their schemas with `tool_search`. Resolve the current owner and workspace with `workspace_snapshot`; these tools require local workspace access. Use absolute `.kronos3d.json` paths inside the assigned workspace. Read the current document and revision with `scene3d_read` before editing; pass that revision to `scene3d_write`. A conflict requires rereading and merging the requested changes. Preserve unrelated objects and stable node IDs.

## Default generated-model workflow

Prefer procedural Three.js generation for this workspace. Hosted Tripo is not wanted unless explicitly requested by the user. For a live frameless procedural asset on the canvas, create a `blenderproject` block with metadata `scene3d:procedural=true`, `scene3d:path=<absolute saved .kronos3d.json path>`, `blender:title="Blend · Procedural"`, and `frame:title="Blend · Procedural"`. This reuses Blend's canvas presentation but runs the editable Three.js document locally without starting Blender. Agent edits use the same revision-checked scene3d_read/write tools. The launcher also exposes **Blend · Procedural**. Do not bind procedural nodes to native Blender object IDs; a GLB handoff remains a separate snapshot.

For explicitly requested hosted generation, the existing native Blend surface's Generate action opens the Tripo tab of the same controls used by the canvas Layers inspector. Configure the key in Settings → Tripo. Completed models import into that owner-bound native project and use its existing selection, transform, native editing and undo controls. This optional native asset flow is separate from the preferred procedural Three.js route above.

## Choose the modeling route

- Procedural adjustable geometry: write a `kronos-scene-v1` document. Use box, sphere, cylinder, torus, plane, or indexed mesh nodes. Rotations are radians. Every node has stable id/name, position/rotation/scale triples, visible, optional dimensions, material and spin radians per second. The document has name, duration (seconds), and environment background/exposure/light/grid.
- Organic or detailed asset generation: check `scene3d_tripo_status`, then submit text or a public reference image URL through `scene3d_tripo_generate`. Generation spends the connected user's Tripo credits. Keep the same requestId for retries of the same submission. Do not resubmit an uncertain outcome with a fresh ID. Poll `scene3d_tripo_task`; import a successful output with `scene3d_tripo_import`. Add the returned absolute modelPath as a model node with provenance `{provider:"Tripo",taskId}` and save the scene. Attached jobs must not resurrect deliberately deleted nodes.
- Native production modeling/rendering: read `kronos-blender` and operate the already-owned Blend engine. `scene3d_blend_import` imports a sibling GLB into that current project. It does not start another Blender engine. GLB handoff is a snapshot, not bidirectional scene synchronization.

The scene inspector edits transforms, materials, visibility, environment and turntable spin; the viewport supports selection, orbit, transform gizmos, frame, undo/redo and GLB export. Model nodes retain their embedded materials until an override is assigned. This is object/scene editing; topology and sculpting belong in Blend.

Open the saved scene using the current file preview in media or a canonical preview block on the canvas. Inspect canvas bounds before placement. Verify a real rendered scene inside the actual KronOS UI; screenshots or invented shells are not live scene previews.

Tripo credentials stay encrypted in the Electron host after entry in Settings, with `TRIPO_API_KEY` as an optional fallback; never put keys in scene documents, renderer state, prompts or URLs. Generation returns a task and then a downloaded GLB, rather than executable provider code. The current UI exposes text generation; the agent tools also support public image URLs. The timeline is turntable playback, not a full animation/audio editor.
