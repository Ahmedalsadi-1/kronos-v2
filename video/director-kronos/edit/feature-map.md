# KronOS — current feature map for film production

Research date: 2026-11-28. Scope: local development working tree. This is a production research inventory, not a release certification.

Evidence levels: **UI** = observed in this session's running development interface; **source** = implementation/registration inspected; **recorded** = existing project capture or verification notes found. Recorded evidence still needs current-shot review before use. A label visible in accessibility navigation does not establish that its screen opened or its operation succeeded.

## Workspace and development

| Feature | Concrete demonstration | Evidence / source | Filming condition |
| --- | --- | --- | --- |
| Four presentations | Show the same project blocks in widgets, tabs, canvas and OS | source: `frontend/app/tab/`, `frontend/app/workspace/kronarchy-shell.tsx` | Verify retained session identity before claiming continuity |
| Native spatial canvas | Arrange live widgets with design objects, notes, shapes and connectors | UI start-page container; source: `integrations/pen/README.md`, `frontend/app/tab/os-workspace.tsx` | Preserve native controls and camera |
| OS shell | Dock, overview, Cover Flow and app surfaces | source: `frontend/app/workspace/kronarchy-shell.tsx`; recorded: `video/public/os-demo/` | Older footage may show previous chrome |
| Command Center | Find an app or command, then show its result | source: workspace command-center modules; README | Capture actual shortcut hints |
| Terminal | Run a benign command against the demo project | source: `frontend/app/view/term/`; recorded: `video/public/promo/terminal.mp4` | Recapture current frame/branding |
| Embedded browser | Research a page and retain it beside the agent | source: `frontend/app/view/webview/`; recorded: `video/public/launch-v2/browser-task.mp4` | Existing clip proves finding a restaurant, not booking one |
| Browser research/library/markup | Inspect the actual available research, saved-page and markup controls | source: `frontend/app/view/webview/browser-research-panel.tsx`, `browser-library-menu.tsx`, `browser-markup-overlay.tsx` | Capture required; no outcome inferred from filenames |
| Files and editor | Open a project file; edit and save; show preview | UI Files shortcut; source: `frontend/app/workspace/native-file-workbench.tsx`, `frontend/app/lsp/` | LSP needs the configured language server |
| Preview | Show the actual supported document/media preview | source: `frontend/app/view/preview/` | Verify each selected file type |
| Changes and review | Inspect a real per-file diff and stage only disposable demo work | UI Changes shortcut; source: `frontend/app/view/workbench/review-provenance.md` | Workbench PR text is a local draft; do not imply publication |
| Worktrees and lifecycle scripts | Separate a demo workspace and show real setup/run status | source: README and `frontend/app/components/system-ui/` | Verify current build's paths before capture |
| SSH and remote work | Show an explicitly labeled remote terminal/file context | source: `pkg/remote/` | Requires configured host; omit unconfigured claims |
| System information | Show actual system metrics | source: `frontend/app/view/sysinfo/` | No benchmark claims |

## KronOS Agent and control

| Feature | Concrete demonstration | Evidence / source | Filming condition |
| --- | --- | --- | --- |
| Main chat and model selection | Submit a bounded task, follow tool activity, inspect result | UI current composer/model/run controls; source: `frontend/hermes/`, `emain/hermes-runtime.ts` | Current product is KronOS Agent; Hermes is runtime |
| Sessions and navigation | Navigate conversations and workspace apps | UI accessibility navigation exposed Sessions sidebar | Sidebar did not become visibly open in the screenshot; recapture required |
| Context and attachments | Attach selected content, then show the agent using it | UI Add to context/attachment controls; source: agent/context modules | Prove selection reached the owning conversation |
| Slash commands | Use `/files`, `/terminal` or `/preview` | source: `frontend/app/workspace/workspace-hermes-panel.ts` | Check actual supported commands in captured build |
| HUD and side chat | Move between compact agent views and project work | source: `frontend/hermes/app/hud/`, `frontend/app/view/hermes/` | Preserve canonical conversation identity |
| Activity, task/evidence graphs | Show action state and the evidence/result it refers to | source: `frontend/types/agent-activity.ts`, `frontend/app/view/use-agent-overlays.ts` | Avoid staging fake success states |
| Delegation and variations | Show separately scoped work and compare real returned outputs | UI run settings; source: `agents/hermes/plugins/advanced-delegation/`, `integrations/pen/README.md` | Configuration/grants required; no unlimited-parallelism claim |
| Bots and messaging | Show a real bot thread and its result | UI Bots/Messaging/Bot mode entries; source: `frontend/app/view/bots/`, workbench channels provenance | Bot conversations are not a human team-chat backend |
| MCP, CLI and skills | Show a tool action affecting the visible project | source: `mcp-kron-term/`, `cmd/`, agent skills | Discovery is not permission or proof of execution |
| Permissions and recovery | Show a real approval/waiting/recovery state when relevant | source: `emain/computer-access-policy.ts`, Control Center | Do not change grants for a shot |
| Local/native app streams | Show a configured app action with visible cursor/result | source: `frontend/app/view/appstream/` | Host permissions/provider required |
| Linux computer/sandbox | Show isolated desktop work beside a browser | UI Sandbox shortcut; source: `pkg/sandbox/`, `frontend/app/view/computers/`, `linux-vms/` | Runtime and provider setup required |
| Device sessions and farms | Show a configured device session and explicit batch status | UI Android/iPhone shortcuts; source: device-farm runtime, Tapflow | Device/phone control stays development/Labs |
| Voice | Show a real configured dictation/voice result | UI dictation/voice buttons; source: `audio-engine/` | Experimental; visible button is not a working-engine proof |
| Desktop companion/overlay | Brief appearance by the current companion | source: `desktop-pet/`, `frontend/pet/` | Choose the actual current character; do not mix identities |
| Plugins | Inspect a manifest-backed contribution and its actual entry point | source: `frontend/app/plugins/` | Development capability, not universal availability |

## Creative work

| Feature | Concrete demonstration | Evidence / source | Filming condition |
| --- | --- | --- | --- |
| Designer / Pen | Create editable text/vector objects, undo, save and reopen | UI hosted Pen editor; source: `integrations/pen/README.md`; recorded: `output/designer-verification/` | Requires staged editor; native editing and live widgets have distinct ownership |
| Blend | Select an object, change transform, undo and show native scene update | UI Blend shortcut; source: `integrations/blender/README.md`; recorded: `output/blend-verification/` | Local Blender required; transparent viewer has material/object limits |
| Blend native sections/animation | Open a specialized editor and show actual timeline movement | recorded: `output/blender-sections/`, `output/blend-verification/verification.md` | Final end-frame retest incomplete; video export not certified |
| Procedural 3D | Open the separate procedural Blend route and demonstrate a supported edit | source: `frontend/app/view/launcher/launcher.tsx`, scene3d tool modules | Separate from native Blender; validate before hero use |
| KronRender account route | Export selected design, inspect generated output, place on canvas | source: `integrations/pen/README.md`, `mcp-kron-term/src/kronrender-agent-tools.ts` | Provider/account required; capture plan only, no generation authorized here |
| ComfyUI canvas | Open workflow, inspect nodes/properties and real job result | source: `integrations/comfyui/README.md` | Separate local runtime, models and nodes required |
| Render comparison | Compare source/variants and pin an actual chosen result | source: `frontend/app/view/rendercomparison/render-comparison.tsx` | Registered now; requires ComfyUI render/job provenance |
| Video Studio | Open a real source/project and inspect caption/edit controls | source: `frontend/app/view/videostudio/` | Registered; end-to-end export not verified here |
| Audio Studio | Import audio and edit an actual transcript/caption file | source: `frontend/app/view/audiostudio/` | Transcription engine optional; no fake transcript |
| Document Studio | Edit a report with actual source references | source: `frontend/app/view/documentstudio/` | Distinct from workbench Documents |
| Data Studio | Load a dataset, inspect and filter rows | source: `frontend/app/view/datastudio/` | Distinct from workbench Databases/Spreadsheets |
| Image Studio | Connect a local ComfyUI server and run an API workflow | source: `frontend/app/view/imagestudio/` | Distinct from account-backed KronRender |
| Game Studio | Open a game project and demonstrate a playable preview | source: `frontend/app/view/gamestudio/` | Registration only; working demo required |
| Floating Island | Inspect the interactive island separately | UI toolbar entry; source: `frontend/app/view/floatingisland/` | Optional development coda; not a core productivity promise |

## Automation and all 17 workbench sections

All 17 sections below appear in `frontend/app/view/workbench/workbench-sections.ts`, map to lazy-loaded implementations in `workbench.tsx`, and were exposed in the running app's accessibility navigation. This session did not perform their mutations.

| Section | Actual scope / useful shot | Important boundary |
| --- | --- | --- |
| Mail | Import/read local EML; Gmail adapter after Settings → Connections → Connect Google | Local archive and Google inbox are separate; hosted refresh function is a separate deployment, and live Google flow is not verified by mocked tests |
| Mentions | Browse saved workspace references | Saved references, not remote mention notifications |
| Tasks | Create a project task, edit and complete it | Use demo records, not personal work |
| Projects | Group tasks in a persistent project | Show actual saved state |
| Review | Inspect live repo diffs; stage/unstage; prepare PR text | PR title/body are local drafts; this adapter does not publish a PR |
| Documents | Edit Markdown/text; save snapshot; restore | Local persistence; no cloud collaboration claim |
| Library | Browse local documents and actual device files | Device files need existing RPC; not the removed Media Library view |
| Calendar | Local events or explicit Google calendar source | Connected provider required for remote changes; local/provider sources separate |
| Calls & recordings | Import/play media; edit notes/transcript; optional explicit recording | No telephony/meeting backend; transcription depends on runtime |
| Booking | Configure hours, buffers and real slot calculation | Show only actual local/configured Google behavior; no public scheduling URL claim |
| Routines | Create/pause/run Hermes schedules and read actual history | Existing Hermes scheduler/profile; no invented event-trigger system |
| CRM & pipelines | Companies/contacts/deals, filters, board and stage changes | Local work records; not a connected sales provider by default |
| Databases | Connect to KronFlow data tables; inspect rows and columns | Runtime-backed data table operations; requires runtime/account |
| Spreadsheets | Edit persisted workbook, basic formulas, CSV/JSON exchange | Basic same-sheet formulas; not Excel compatibility or cloud sync |
| Forms | Draft/publish a local schema and persist real responses | Local publication; no public endpoint or email distribution |
| Sharing & team access | Inspect actual KronFlow users/roles management | Does not share local KronOS tasks/documents/forms |
| Logins & passwords | Inspect credential metadata and supported provider fields | Existing encrypted KronFlow storage; do not film secrets or imply all OAuth flows supported |

Additional automation: native KronFlow/n8n canvas, node picker, inspector, execution history, agent/tool/widget nodes, and distinct workflowcanvas/plugin routes. See `integrations/n8n/README.md`, `frontend/app/tab/os-original-workflow.tsx`, `frontend/app/view/workflowcanvas/`. Prepared runtime/editor and a verified flow are capture prerequisites.

## Labs, optional and compatibility surfaces

- iPhone client and paired host bridge: Labs. Android/iPhone simulator controls and Tapflow device sessions need separate explicit setup. Keep a visible Labs/development label.
- Personal productivity: registered `personal` route uses `frontend/app/workspace/personal-productivity.tsx`; inspect separately from the newer 17-section workbench.
- `waveai`, `warpagent`, `waveconfig`, compatibility chat routes and module names are not separate products to market. KronosCode is retired regardless of old feature-guide wording.
- `vdom`, `tsunami`, tips/help/launcher, installed-app listing and sysinfo aliases are implementation/support surfaces. Include in the machine inventory without inflating the marketing feature count.
- Standalone `medialibrary` is absent from the current registry, explicitly filtered by the launcher, and remapped to `preview` for compatibility. Older documentation lists it; use the current Library or ComfyUI asset library only after verifying their behavior.
- The new registry includes `workbench`, `rendercomparison` and `floating-island`; its main agent surface is hosted separately. Do not mistake absence of direct `hermes` registration for absence of KronOS Agent.

## Live inspection limits

The current window was `KronOS (Dev)` and its start page visually showed the hosted editor, project prompt, model/run controls and Blend/Terminal/Changes/Files/Tasks/device/sandbox shortcuts. The sidebar entries were present in accessibility state, but screenshots did not show the sidebar transition. Further button actions did not produce a confirmed visible capability panel or Command Center. This is a capture blocker to resolve before recording a navigation sequence, not evidence that the underlying features work or fail.

## Capture priorities

1. Current neutral project start → bounded agent request → browser/file/terminal result → diff/live preview.
2. Same project across workspace presentations, with readable controls and session continuity.
3. Designer editable result and a separate native Blend edit/undo sequence.
4. Persistent tasks/documents/spreadsheet/form examples with local labels.
5. One configured KronFlow execution and one computer/sandbox task.
6. Optional Google/voice/mobile/provider chapters only after their actual runtime is demonstrated.

Every final shot must establish: starting state → actual action → visible verified result. Existing stills, source code and registrations alone cannot replace that sequence.
