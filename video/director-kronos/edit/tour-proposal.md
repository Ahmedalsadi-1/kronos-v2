# KronOS guided feature tour — proposal

Draft, unapproved · 2026-11-28 · English · proposed 5:50 master, 1920×1080, 30 fps.

This is an editorial and capture plan, not a claim that the listed actions have been executed in this session. Timing is estimated until the footage and approved narration exist. The tour covers every current product family and all 17 workbench destinations; compatibility view IDs are an inventory appendix, not separate advertised products.

The central promise: **Keep the work, the tools, and the agent in the same place.** A small launch project carries the tour: research a concept, edit its page, review a change, create an editable visual, and organize the next steps. A visible project name and recurring source document make the connections understandable.

## Two possible structures

**A — Follow the project (recommended).** Start with an actual finished workspace and retrace the actions that made it. The recurring object is a project brief: it starts as a document, supplies browser and coding context, becomes an editable design, and ends beside the project’s tasks. Each chapter answers a real question: Where do I work? How does the agent act? What can I make? How do I organize it? The payoff is returning to the initial workspace with its work understood. This preserves a story while making the broad feature set navigable.

**B — Choose your room.** Command Center is the recurring doorway through a developer room, creative room, operations room, and computer lab. Begin with a rapid actual app-switcher reveal; each selection opens a different working environment. End at Overview with the rooms still present. This accommodates breadth and chapter browsing, but may feel like a catalogue unless each room contains a complete action and visible result.

Both directions borrow only the shareable camera, carrier-object and continuity logic of the director library’s `motion-showvideo` showcase. Its private sound, Apple assets, personal content and exact look are excluded. The tour itself remains mostly readable screen capture; transitions are for chapter boundaries, not every click.

## Proposed chapter spine

| Time | Chapter | Action and visible outcome | Capture requirement |
| --- | --- | --- | --- |
| 0:00–0:15 | Start with the work | Open on a real project: brief, browser, terminal and editable visual beside KronOS Agent. Select the brief and show it in context. | Fresh neutral project; genuine artifacts and completed actions. |
| 0:15–0:45 | Arrange your workspace | Demonstrate tiled widgets, tabs and splits, spatial canvas, then the OS shell’s dock/Overview/switcher. Return to the same browser or terminal to establish continuity. Show Command Center once. | Record all four presentations in a prepared build. Preserve native canvas controls and Settings. Do not imply every integration supports every presentation. |
| 0:45–1:20 | Work with the agent | Submit one bounded local request; show tool activity, an actual result and its source. Briefly expose `/files`, `/terminal`, `/preview`, selection context, task/evidence activity, side chat or HUD. Show one scoped delegation only if its working run can be captured. | Managed Hermes ready; deterministic local task; no fake progress or invented output. Distinguish KronOS Agent from the optional Pi side agent. |
| 1:20–1:55 | Build and inspect | Terminal runs a harmless project command; browser displays its real local page; file browser opens the source; editor changes a headline; preview updates; Review shows the exact diff. Show a remote connection as a short separate insert if configured. | Demo repository, known command, local server, LSP if claimed. A configured SSH target is needed for remote footage. |
| 1:55–2:40 | Create in the workspace | In Designer, change an actual editable layer and undo. In Blend, select/transform one real object and undo. Show one completed image job placed back on canvas. Add a compact studio strip: video captions, audio captions, data filtering and playable game preview. | Prepared Pen runtime; Blender for native Blend; compatible local ComfyUI workflow/models or separately approved account image generation; local media and dataset. Label development integrations. |
| 2:40–3:15 | Automate and control | Show a small KronFlow workflow with an observable local output; expose run history. Inspect a configured computer session, demonstrate one safe action and its visible result, and show the existing takeover control. Briefly show schedules and activity recovery. | Prepared n8n/KronFlow runtime; no external sends or purchases; existing computer permissions/provider. A real successful run must replace a node-only beauty shot. |
| 3:15–5:00 | Organize the work | Demonstrate the 17 workbench destinations in the sequence below. Reuse the project and artifacts; each cut shows one action/result, not only an empty panel. | Scoped local records and media. Connected services must be configured and independently verified before filming their claims. |
| 5:00–5:20 | Extend your environment | Show existing Settings for skills, MCP and tool configuration; one tool action affects the same visible workspace. Briefly show system info and a desktop companion if present. | Read-only settings footage. Do not expose tokens, private paths or personal histories. No change to existing Settings implementation. |
| 5:20–5:40 | Labs appendix | Clearly marked Labs: iPhone host connection, simulator/Android device surface and Tapflow where running. Optional voice is explicitly Experimental. | Paired host/device and existing permissions. Show only an actual connected run; otherwise use a short honest status card and move the demonstration to a later film. |
| 5:40–5:50 | Return to the project | Return to the same persistent workspace with the brief, verified outputs and next task visible. Close with KronOS and an approved private-beta CTA. | Current mark; no invented availability, performance or customer claims. |

A 5:50 overview cannot teach the setup of every integration. It can demonstrate the working model and one meaningful action per destination; chapter links and follow-up tutorials supply depth. If a required service is unavailable, retain coverage in the accompanying feature map and make its verification limit explicit rather than fabricating a successful operation.

## The 17 workbench destinations: 105-second sequence

These are current source registrations in `frontend/app/view/workbench/workbench-sections.ts`, all mapped to actual lazy-loaded implementations in `workbench.tsx`. Times are within the master.

| Time | Destination | Proposed demo action → evidence | Scope and limit |
| --- | --- | --- | --- |
| 3:15–3:22 | Tasks | Change a demo task’s status → list and detail reflect it. | Local workspace records; avoid implying assigned human notifications. |
| 3:22–3:28 | Projects | Open the same project → its tasks and metadata remain linked. | `tasks.tsx` supplies both task and project views. |
| 3:28–3:35 | Documents | Save one sentence, inspect a prior snapshot → reopen the saved content. | Local documents and Markdown/plain-text exchange; no cloud collaboration claim. |
| 3:35–3:41 | Library | Switch from document library to actual device files → open a file preview. | Real file listing requires KronOS RPC; no browser-preview fake filesystem. |
| 3:41–3:48 | Review | Open the earlier headline diff → inspect it beside its file. | Live backend git review; PR title/body are local drafts, not an automatically published PR. |
| 3:48–3:54 | Mail | Open a neutral imported message and save a draft → persistent draft appears. | Local archive by default. Connected Gmail only with configured account and real verification; no send needed. |
| 3:54–4:00 | Mentions | Save a task/document reference → open its resolved record. | Reference browser and saved pins, not remote notification delivery. |
| 4:00–4:06 | Calendar | Open a local project event → edit its time and verify the grid. | Google calendar is a distinct configured source; do not imply invitations were sent. |
| 4:06–4:12 | Calls & recordings | Play an owned local clip and click a transcript timestamp → playback seeks. | Local playback/recording and imported transcript; optional speech runtime. No connected telephony claim. |
| 4:12–4:18 | Booking | Select a local availability slot → show the actual persisted reservation. | Keep local/Google target clear; no public hosted booking URL claim. |
| 4:18–4:24 | Routines | Inspect a configured routine and its real history → identify schedule and status. | Existing Hermes scheduler, selected profile; no invented runs or second scheduler. |
| 4:24–4:30 | CRM & pipelines | Move a demo deal to a new stage → pipeline reflects its saved state. | Local CRM records; do not imply external CRM sync. |
| 4:30–4:36 | Databases | Inspect a prepared KronFlow table → filter/read one actual row. | Runtime/account and scoped table needed; this is not the local CRM store. |
| 4:36–4:42 | Spreadsheets | Edit a source number → `SUM` recalculates. | Local workbooks; arithmetic/references and supported same-sheet functions, not Excel or cloud-sheet parity. |
| 4:42–4:48 | Forms | Open a locally published form and submit dummy answers → persisted response row. | Local publication only; no public hosting or remote audience claim. |
| 4:48–4:54 | Sharing & team access | Inspect prepared runtime roles → show the actual scope in the UI. | KronFlow users/roles, not app-wide sharing of local documents/tasks/forms. No invitations or role changes needed. |
| 4:54–5:00 | Logins & passwords | Show neutral credential names/types and supported editor fields → close without changes. | Existing encrypted KronFlow credential backend. Never reveal values or imply every OAuth/provider form is supported. |

## Coverage beyond the workbench

| Family | Concrete material to capture | Verification boundary |
| --- | --- | --- |
| Workspace and shell | Tiled splits; tabs/reorder/splits; canvas notes/shapes/connectors/live frames; OS dock, Overview, Cover Flow; Command Center. | Source supports four presentation modes. Current live build must verify continuity and shortcut labels. Preserve native canvas and Settings. |
| Agent and evidence | Full chat, sessions sidebar, model/run settings, selected-context attachment, slash commands, working tool badges, result, task/evidence graph. | Managed Hermes is current. Retired KronosCode branding is not a launch feature. Source registration does not prove an agent run succeeded. |
| Agent operations | Existing capabilities manager: installed skills, instructions, toolsets, MCP and profile scope; configured bot conversation; optional scoped subagent progress. | The standalone skills workbench section has been removed; its compatibility page links to the existing Settings manager. Do not invent a second capability destination. |
| Development | Terminal; Chromium browser and local page; files/editor/LSP/preview; diff/worktree; SSH; lifecycle command output. | Real local/remote target and visible command output. Stage/discard or file mutations require disposable demo content. |
| Designer | Real Pen toolbar/layers/properties, vector/text edit, undo, persistence, editable document export, live widget geometry. | Prepared vendor runtime required. Export preserves editable design and live-widget references, not running terminal/browser contents. |
| Blend | Native object selection/transform/undo, transparent mesh on canvas, native specialized section. | Local Blender required, not bundled. Canvas viewer does not reproduce full shader/render fidelity; native specialized editors remain relevant. |
| Procedural 3D | `Blend · Procedural` launcher entry, deterministic generated scene and editable parameters if available. | Separate route (`scene3d:procedural`) from native Blender; capture must establish which engine is shown. |
| Image/render | ComfyUI workflow, actual job result, source/variant render comparison, selected composition image placed back on canvas. | ComfyUI requires local server/models/workflow. Account-backed KronRender is a separate provider path and may upload material/use credits; obtain specific approval before running it. |
| Studio tools | Video import/caption/trim/project export; Audio SRT editing/export; Document Studio source/report; Data Studio filter/edit; Game Studio playable preview/HTML export. | These are bounded tools. Video source currently exports project JSON/SRT, so do not promise finished movie rendering from Video Studio. Audio transcription requires cached model/runtime. |
| Computer and sandbox | Computer provider chooser, configured Linux desktop or VM, native app stream, visible safe action, takeover state. | Provider-specific runtime and existing host permissions required. Distinguish host/native/browser/sandbox routes. |
| Workflows | Native KronFlow/n8n editor, node picker/properties, credentials metadata, run output/history; distinct legacy workflow canvas only if still relevant. | Prepared runtime/editor bundle. A workflow must actually execute before claiming its outcome. No implied Blender→KronRender→KronFlow automatic exchange. |
| Optional personal surfaces | Personal productivity, system information, installed-app launcher, desktop pet/overlay. | Show actual active implementation, not older artwork or a different companion identity. |
| Labs | Android emulator, iPhone Simulator/paired client, Tapflow device sessions/batches; Experimental voice. | Persistent Labs/Experimental labels; configured device/host and tested run required. |
| Playground | Floating Island play/record/replay/compare controls, if wanted as an ending extra. | Actual registered `floating-island` surface; optional playful demonstration, not a core productivity claim. |

## Current source findings that change the film

- `frontend/app/block/block.tsx` currently contains **38 registrations**, including `rendercomparison`, `workbench` and `floating-island`. Registration count is implementation inventory, not a product benefit or release-readiness number.
- `medialibrary` resolves to `preview` in `retired-chat-view.ts`; the launcher filters the former standalone ID. Film the current Library/file preview, not a retired Media Library product.
- `chathubv2`, `kronoschat` and `kronoschamber` resolve to the Hermes surface. The current block registry does not itself register `hermes`; the supported agent host/panel is a different integration path. Do not launch compatibility IDs as if they were separate products.
- The current Google setup guide specifies **Settings → Connections → Connect Google**, using the identity linked to the KronOS account. Older mail provenance still describes Desktop-client import first. The default film should use the current Connections flow only if already configured; show local mail/calendar otherwise. Hosted token-refresh deployment remains a separate setup step, and reconnect may be needed.
- `workbench.tsx` maps Databases to `crm.tsx`, whose database adapter uses actual KronFlow table/project/row routes. It is distinct from the local CRM record model and the local spreadsheet engine.
- `integrations/pen/README.md` documents both ComfyUI and account-backed image editing routes. They are alternatives, not a requirement that all image generation uses a local model.
- `integrations/blender/README.md` explicitly limits material fidelity and says automatic cross-engine exchange is not implemented. A montage must not imply that an object passed through all three engines unless a separate real workflow demonstrates it.
- Video Studio source exposes caption/project editing and JSON/SRT export. A full video-render/export claim would exceed the observed implementation.

## Capture preparation and evidence

1. Create or select a neutral disposable project with an owned brief, a small source repository, a local page, one image, a small CSV and an owned audio/video clip. Prepare a private-beta watermark and neutral demo account labels in the edit. Do not modify real project content for a film.
2. The parent owns live UI inspection/capture. Collect full-resolution clean recordings first; retain uncut source around each action. Record app build/revision, feature route, prerequisites, exact action and observed outcome alongside each take.
3. Record core local features first. Then verify optional runtime readiness individually: Pen, native Blender, procedural 3D, ComfyUI, KronFlow/n8n, computer provider, SSH and paired devices. A missing integration does not block the whole tour; use a clearly labeled coverage note and keep its actual demo pending.
4. Use the current existing Settings. A capabilities page in the tour should inspect state, not install tools, connect accounts, grant access or expose credentials. Provider consent and paid/uploading generation are separate user decisions.
5. Build a coverage ledger: source-confirmed / observed UI / action succeeded / capture approved. This proposal is currently source-confirmed, with inherited live observation only where the parent recorded it. No fresh execution is claimed here.
6. Capture sound and cursor feedback with the work. Narration remains a draft until script approval; use an existing user recording or separately approved voice setup. No paid calls, installs or uploads have been made for this proposal.

## Creative review before production

Choose A or B, approve the audience/length and the Labs appendix, then select two actual scene looks in an A/B board (also offer Figma). The detailed HTML storyboard should use real peak-frame stills and an animatic before full production. Director’s brief, concept, script, design, storyboard and animatic gates remain unapproved; this document does not bypass them.

## Source trail

- `frontend/app/block/block.tsx`, `retired-chat-view.ts`, `frontend/app/view/launcher/launcher.tsx` — current registrations, compatibility routing and launch entries.
- `frontend/app/view/workbench/workbench-sections.ts`, `workbench.tsx`, models and `*-provenance.md` — all 17 destinations and their data/runtime limits.
- `frontend/app/view/workbench/google-workspace-setup.md` — current Google connection path and service scope.
- `integrations/pen/README.md`, `integrations/blender/README.md`, `integrations/comfyui/README.md` — creative runtime contracts and limits.
- `frontend/app/view/videostudio/video-studio.tsx`, `audiostudio/audiostudio.tsx`, `datastudio/datastudio-model.ts`, `gamestudio/game-studio.tsx`, `floatingisland/floating-island.tsx` — concrete studio operations.
- Root `README.md` and project `AGENTS.md` — product framing, private-beta/Labs and canvas preservation requirements.
