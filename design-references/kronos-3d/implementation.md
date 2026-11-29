# KronOS editable 3D workflow

## Evidence and generation responsibility

Read-only analysis of installed Kimi 3.2.28 found Edit3D editor 0.2.6, SDK 0.2.3, CLI 0.2.2, and model3d_generation 0.2.8. Edit3D is the scene authoring, inspection and persistence layer. Its presence is not evidence of a proprietary mesh generator. Kimi's model-generation plugin separately submits jobs to its gateway; the examined generation integration is Tripo. Kimi also authors procedural Three.js scenes and Blender Python. The supplied slides mention Meshy, CAD and other routes, but do not establish that every route is bundled or used for every request.

Kimi's shipped outer UI projects selection, tree, property/material metadata and playback state from the SDK. Actions dispatch typed commands to the runtime. Stable registered object IDs connect viewport selection, inspector changes and agent context. Parameter edits and autosaved state are separate from authored scene source. Its timeline also supports camera shots, clips, audio and subtitles.

The independent KronOS implementation uses the existing installed Three.js dependency. No Kimi SDK implementation was copied. Local investigation evidence and detailed control dispatch map are under `/tmp/kimi-3d-investigation/`, including `kimi-controls-map.md`, `edit3d-generation-findings.md`, and `sdk-analysis/findings.md`. These are static package observations; Kimi's runtime UI was not visually exercised in this phase.

## Existing KronOS surfaces

Keep the real media panel, file browser, widget tabs, chat frame and canvas controls. The existing Blend toolbar has a 3D Scene action. It creates an editable `.kronos3d.json` file and opens the current file preview tab. The same canonical preview view can be placed on the native canvas. All new styles are scoped to scene content and consume KronOS `--kt-*` colors. The standalone component harness contains only scene content, without a recreated app shell.

The Three.js viewport supports orbit, selection, translate/rotate/scale gizmos, frame, grid and turntable playback. The inspector exposes object visibility, transforms, material overrides and environment. Stable IDs link the viewport and collection. Selection feedback attaches structured object/time/path/revision context to the existing chat draft. Autosave uses optimistic file revisions, atomic writes and external-change refresh. External refresh resets local undo history to prevent undo from deleting agent additions.

Tripo jobs run in the Electron host. API keys remain in `TRIPO_API_KEY`; the renderer receives job progress and local asset paths. Durable request IDs avoid automatic duplicate paid submissions after network uncertainty. Downloaded assets remain recoverable until a saved scene references them. An attached asset subsequently deleted by the user is not automatically recreated.

Generation uses Tripo API v3 rather than retired v2. Text generation is exposed in the inspector; public reference image URLs are also supported by the agent tools. Official contracts: https://developers.tripo3d.ai/en/docs/quick-start and https://developers.tripo3d.ai/en/docs/generation-text-to-model/standard . Live paid generation was not exercised in validation.

Continue in Blend exports the currently loaded scene to a sibling GLB and imports it into the existing owner-bound Blend engine. This is a snapshot handoff. Native mesh topology, sculpting, complex modifiers and production rendering remain in Blend. The scene timeline currently supports turntable playback, not Kimi's full shot/audio/video timeline. GLB previews support embedded resources, bundled Draco and Meshopt decoding; external model resources are rejected.

## Validation

Backend tests cover revision conflicts, confinement, job deduplication, ambiguous submissions, downloaded/attached recovery, malformed journals, symlink/corrupt outputs and current Blend ownership. Scene validation tests cover IDs, transforms, mesh allocation bounds and model paths. GLB/STL loader tests cover embedded resources and allocation limits. The component harness is built with `node frontend/preview/scene3d-preview-server.mjs --build` and served with the same script without `--build`.

## Observed native UI result

The running KronOS development app opened the scene through its real file/media tab. The same preview appeared on the native canvas and was expanded using the existing Preview focus control. Captures are `output/scene3d-preview/kronos-media-actual.jpg`, `kronos-canvas-actual.jpg`, and `kronos-tripo-actual.jpg`. The native GLB action produced a 106,004-byte file containing all four named lamp meshes. No new Blend engine was launched and live Tripo generation was unavailable without the host key.

Targeted validation: 32 Vitest checks (host/client/editor/document/model loader), 12 MCP checks, and one Python timeout check passed; scene component production build and scoped ESLint passed. Native file paths beginning with `~/` are expanded through the existing host home-directory API before the trusted scene IPC call.

The full repository TypeScript check did not complete: the default heap run exhausted memory, and the larger-heap run was stopped after six minutes without diagnostics. This is not a typecheck pass. Scoped ESLint completed successfully with the repository configuration after correcting the keyboard handler. Preview production compilation and the MCP TypeScript build passed.

## Revised native Blend workflow (2026-11-22)

The default generated-model flow now uses Blend's existing scene surfaces. The media toolbar's Generate action opens a Tripo section in the existing `BlenderLayerControls`; that same controls component is hosted by the canvas Layers inspector. It no longer creates a `.kronos3d.json` preview window as its default action. The independent Three.js file editor remains available for procedural scene files.

Settings → Integrations → Tripo accepts a password-masked API key, encrypted with Electron safeStorage in the host. No API returns the saved key to the renderer. A saved key takes priority over `TRIPO_API_KEY` and applies immediately without another restart. Credential operations use a separate trusted-frame IPC channel unavailable to agent scene tools.

Generation journals are scoped to the existing Blend owner/session/scene. Successful jobs download a bounded GLB, verify the same native project is active, and import through that existing engine. Native objects are tagged by task ID to recover an uncertain import without duplicating the asset. Native import failure leaves the downloaded job recoverable. The new selection, geometry, transforms and undo continue through the existing Blend model and renderer rather than an additional viewport/editor implementation.

The user chose to enter the key later. No live paid Tripo request has been made. Live generation and editing the generated result in both presentations remain pending until a key is saved. Existing native Blend surfaces and Settings were inspected in the running app; mocked generation/import, credential storage, ownership and recovery tests validate the local plumbing.

Revised-flow validation: 42 targeted tests passed across credential storage, native scene ownership/import recovery, Tripo controller, Settings navigation, and media-panel retention. Scoped ESLint passed. Electron main and preload builds passed and were loaded by restarting the development app. The full repository TypeScript check was stopped after several minutes without diagnostics; it remains unverified. The live media panel shows the existing Blend scene with the new Tripo controls; this is not a generated Tripo model.
