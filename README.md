<p align="center">
  <a href="https://ahmedalsadi-1.github.io/kronos-releases/">
    <img alt="KronOS icon" src="./assets/brand/favicon.svg" width="96">
  </a>
</p>

<h1 align="center">KronOS</h1>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/brand/logo-animation.gif">
    <img src="./assets/brand/logo-animation-light.gif" alt="KronOS orbital star animation" width="180">
  </picture>
</p>

<p align="center">
  <strong>A living workspace for human + agent development.</strong><br>
  Terminal · Browser · Files · Sandboxes · Desktop control · AI
</p>

<p align="center">
  <a href="https://ahmedalsadi-1.github.io/kronos-releases/"><img alt="Website" src="https://img.shields.io/badge/Website-KronOS-000000?style=flat-square&logo=google-chrome&logoColor=white"></a>
  <a href="https://github.com/Ahmedalsadi-1/kronos-releases/releases"><img alt="KronOS releases" src="https://img.shields.io/badge/KronOS-Releases-6C5CE7?style=flat-square"></a>
  <a href="https://ahmedalsadi-1.github.io/kronos-releases/docs/"><img alt="Documentation" src="https://img.shields.io/badge/Docs-KronOS-00B894?style=flat-square"></a>
  <a href="https://discord.gg/XfvZ334gwU"><img alt="Discord" src="https://img.shields.io/badge/Discord-Join-5865F2?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.ko.md">한국어</a>
</p>

<p align="center">
  <img alt="Current KronOS home screen with the agent composer, app shortcuts and connected tools" src="./assets/readme/homescreen.png" width="95%">
</p>

KronOS is a persistent desktop workspace for your apps, agents, and models. Keep terminals, browser pages,
files, previews, and agent conversations together, then arrange them as tiled widgets, tabs, a spatial canvas,
or a desktop shell.

KronOS Agent is the conversation and control surface, backed by a managed Hermes runtime. It connects workspace
context with terminal, file, browser, and computer tools, while showing tool activity, approvals, and results.

**Status:** private-beta development. macOS is the initial release target; Windows and Linux builds remain under
evaluation. The iPhone client is Labs work. Source integrations described here do not guarantee availability in a
published installer.

[Downloads and release notes](https://github.com/Ahmedalsadi-1/kronos-releases/releases) ·
[Product website](https://ahmedalsadi-1.github.io/kronos-releases/) ·
[User documentation](https://ahmedalsadi-1.github.io/kronos-releases/docs/)

## Work in one place

- **Keep project context visible.** Open terminals, documentation, local web apps, files, and previews beside the agent.
- **Change the presentation.** Use the same blocks across four workspace modes without rebuilding your workspace.
- **Give the agent context.** Attach selected widgets and task cards as focus or evidence; follow actions and results
  through activity overlays and task/evidence graphs.
- **Review development work.** Use workspace worktrees, per-file changes, scheduled automations, and lifecycle scripts.
- **Work locally or over SSH.** Remote terminals, files, and previews share the local workspace model.

### Four workspace modes

| Mode          | How you work                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------- |
| Tiled widgets | Arrange live blocks in resizable splits and magnify a surface when you need focus.                |
| Tabs          | Use a browser-style widget tab strip with reordering and split panes.                             |
| Canvas        | Move and resize widgets alongside notes, shapes, connectors, and agent task cards.                |
| OS            | Use the KronOS desktop shell with a dock, overview, Cover Flow switcher, and native app surfaces. |

The `app:layoutmode` setting accepts `widgets`, `tabs`, `canvas`, or `os`:

```json
{
  "app:layoutmode": "canvas"
}
```

Command Center (`Cmd+Shift+Space`) provides access to apps, commands, and workspaces. The agent has a separate
command palette (`Cmd+Shift+P`) and `/files`, `/terminal`, and `/preview` commands.

### Agent and workspace tools

KronOS starts and monitors the managed Hermes runtime and exposes connection and recovery state in the app.
The agent can use workspace tools, configured MCP servers, and task-specific skills. Available tools depend on the
active surface, runtime configuration, and granted permissions.

The workspace includes terminal sessions, an embedded Chromium browser, file browsing, Monaco-based editing with
language-server support, and previews for documents and media. Computer and app-stream surfaces require their
configured providers and host permissions. Host, browser, and sandbox actions use distinct routes; tool discovery
does not itself grant permission to execute a tool.

See the [Hermes tool bridge](./agents/hermes/README.md),
[delegation integration](./agents/hermes/plugins/advanced-delegation/README.md), and
[computer provider model](./emain/computer-plugins/README.md) for implementation details.

### Development integrations

These integrations have separate setup requirements and verification limits. Treat them as development capabilities
unless the release notes explicitly include them.

| Integration     | Scope and setup                                                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workflows       | n8n editor, nodes, credentials, and execution connected to workspace tools. Requires its separately prepared runtime; see [n8n setup](./integrations/n8n/README.md).        |
| Designer        | Hosted Pen editor with KronOS document storage and agent routing. Requires separately staged vendor artifacts; see [Pen setup and licensing](./integrations/pen/README.md). |
| Image workflows | ComfyUI editor connected to a local server. Models and Python nodes come from that server; see [ComfyUI setup](./integrations/comfyui/README.md).                           |
| Linux desktops  | Isolated desktop execution and visible computer use. See [KronOS Linux on Apple silicon](./docs/os-mode/kronos-linux.md).                                                   |
| Voice           | Optional Python speech capture, transcription, and speech output. Experimental; see [audio engine](./audio-engine/).                                                        |
| iPhone          | Labs client and paired-host bridge. See [mobile setup and limitations](./mobile/README.md).                                                                                 |

The repository also contains creative studios, productivity surfaces, desktop pets, and device-session integrations.
Registration in source is not evidence that a surface is ready for release. The
[feature reference](./docs/motion-designer/FEATURES.md) records development status and visual examples.

## See the workspace

These screenshots and looping recordings show the November 2026 development build. Device control and creative integrations
require their configured local runtimes; the iPhone work remains Labs.

### Chat beside your work

The home screen brings the project prompt, agent composer, and workspace entry points into one view. Choose this
computer or a working folder, open a bot conversation, or select a configured app connection beneath the composer.
The shortcut grid opens surfaces such as Blend, Terminal, Changes, Files, Tasks, device emulators, and the Sandbox VM.
Local server links and recently visited pages below the grid provide a way back to work already in progress.

![KronOS home screen with the agent composer, app shortcuts, local servers and recently visited pages](./assets/readme/homescreen.png)

### Connect apps and tools

The composer’s app picker brings installed Mac applications and service connectors into the same menu. In this
capture, the searchable Mac app list appears above connector entries for Gmail, Slack, and ClickUp, with an option to
add another connector. This is where you choose the application or service context for the conversation; access to a
service depends on its account connection and granted permissions.

![Composer app picker with a searchable Mac application list, service connectors and an Add connector action](./assets/readme/connectors-and-apps.png)

### Expand the browser and keep chat close

The embedded browser fills the workspace while the floating chat island keeps KronOS Agent within reach of the page.
Browser navigation, the address bar, annotation, and page controls remain visible above the content, while workspace
tabs keep other surfaces accessible. The composer overlays the lower part of the page, so you can continue the
conversation without giving up the expanded browser view.

![Expanded embedded browser with navigation and annotation controls, workspace tabs and a floating agent composer](./assets/readme/browser-chat-island.png)

### Arrange live surfaces on the canvas

The canvas places live surfaces in a spatial workspace with room to arrange them around the task. This capture shows
a browser surface near the top, a Blend scene at the lower right, and the floating chat composer below. The left tool
rail provides canvas tools, while the bottom-right controls keep workspace zoom and folder access close at hand.

![Spatial canvas with browser and Blend surfaces, a floating agent composer, canvas tools and zoom controls](./assets/readme/canvas.png)

The second canvas view opens the side panel for slides, the scene hierarchy, and object properties. A selected cube’s
position, rotation, and scale appear alongside the Blend operator list, while the live scene remains on the canvas.
The panel also exposes presentation and PDF export actions, showing how scene inspection and presentation controls
can share the same workspace.

![Canvas with slides, scene hierarchy, cube transform controls, Blend operators and presentation actions in the side panel](./assets/readme/blend-canvas.png)

### Inspect a 3D scene

Blend brings a scene viewport and its editing controls into the workspace beside the agent conversation. The selected
cube fills the viewport; the scene tree lists its model, camera, and light, and the inspector exposes position,
rotation, and scale. Viewport tools and the searchable operator list provide additional editing entry points. This
capture shows a simple cube scene in the development integration, which requires its configured local Blender runtime.

![Blend viewport with a selected cube, scene tree, transform inspector, viewport tools and searchable operators](./assets/readme/blend.png)

### Inspect animation in Blend

The animation workspace adds a camera track and time ruler beneath two scene views. Split view keeps the larger
preview and the selected object visible together, while the scene hierarchy and transform inspector remain available
on the right. Playback, timeline zoom, and annotation controls sit around the working area, with the agent composer
alongside the scene. This development integration requires the configured local Blender runtime.

![Blend animation workspace with split scene views, a camera track, playback controls and the scene inspector](./assets/readme/blend-animation.png)

### Inspect mobile devices beside the agent

The side-by-side device layout places an Android emulator and iPhone Simulator next to the agent conversation. Each
device has its own header and controls, and both home screens are visible at once for comparing their current state.
These are developer device-control surfaces that require their local runtimes; the iPhone work remains Labs and does
not imply that a released mobile client is available.

![Android emulator and iPhone Simulator home screens displayed side by side with their controls and the agent conversation](./assets/readme/devices.png)

The dedicated iPhone layout gives the simulator more space while retaining a full conversation pane on the left.
The device header identifies the selected iPhone and iOS version, with device actions above the screen and a live
status indicator below it. The composer stays available beneath the conversation, keeping the device view and its
related instructions together. This is also a Labs developer surface.

![Dedicated iPhone Simulator view with device identity, screen controls and live status beside the agent conversation](./assets/readme/iphone-simulator.png)

### Work with a bot team

Bot mode brings conversations with configured agents into a shared workspace. The left sidebar lists conversations,
while participant tabs across the top provide views for everyone, the user, and individual bots. The captured exchange
shows one bot handing a calculation to another and the second returning a verification, with sender and recipient
labels making the handoff visible. The composer remains at the bottom for continuing the conversation.

![Bot conversation workspace with a conversation sidebar, participant tabs and a recorded handoff between two bots](./assets/readme/bot-mode.png)

The bot studio provides a focused place to assemble and configure a bot team. The member list includes edit actions,
an Add member control, and a group-chat entry point; separate Tools and Instructions sections provide configuration
entry points for the team. The footer shows the member count and an Open group chat action. These bots use the
existing agent runtime.

![Bot studio with team members, edit actions, Add member, Tools, Instructions and an Open group chat button](./assets/readme/bot-studio.png)

### Configure the workspace

Settings opens over the current workspace, keeping the conversation visible behind it. The navigation groups general
preferences, browser options, and workspace surfaces, while the displayed Chat page exposes preview size, personality,
timezone, reasoning-block visibility, and image-attachment preferences. This view shows the existing settings surface
used to adjust how the agent and workspace behave.

![Settings overlay with grouped navigation and chat controls for previews, personality, timezone, reasoning blocks and attachments](./assets/readme/settings.png)

Connections provides a searchable integration catalog alongside account connection details. This capture shows Gmail
and Google Calendar as connected, with other catalog entries such as Slack, Notion, GitHub, Linear, and Figma below.
The selected Gmail panel explains its supported mail actions and identifies the connected account. Catalog entries
and connected services are shown separately, so appearing in the list does not by itself mean a service is authorized.

![Connections catalog with connected Gmail and Calendar entries, available services and the selected Gmail account details](./assets/readme/connections.png)

### Watch the flow

These GIFs preserve the full supplied recordings at their original playback speed. They use a reduced frame rate and
resolution so they can play inline on GitHub.

**Workspace flow**

![Recorded KronOS workspace flow](./assets/readme/flow.gif)

**Browser flow, agent tree and cursor animation**

![Recorded browser flow with the agent tree and cursor animation](./assets/readme/browser-agent-flow.gif)

**Canvas interactions**

![Recorded interactions with the KronOS canvas](./assets/readme/canvas-interactions.gif)

## Develop from source

This is the KronOS application source repository. Public downloads are maintained separately in
[kronos-releases](https://github.com/Ahmedalsadi-1/kronos-releases/releases).

Start with **Node.js 22**, **Go 1.25.6 or newer**, **Task**, and the platform build tools required by Electron's native
dependencies. The optional n8n integration requires **Node.js 24 or newer** and has its own preparation process.
Building the native agent harness also requires Rust/Cargo. Consult each integration guide before enabling it.

```bash
git clone https://github.com/Ahmedalsadi-1/kronos-v2.git
cd kronos-v2
task init
task dev
```

`task init` installs the root and documentation Node dependencies and resolves Go modules. It does not provision
every optional runtime, model, or vendor editor. In particular, the application build checks for a staged Pen runtime;
follow the [Pen staging instructions](./integrations/pen/README.md) if that check fails.

The [build guide](./BUILD.md) contains platform prerequisites and debugging information. It still includes upstream
Wave clone examples; use the KronOS clone command above for this repository. Main-process and preload changes require
stopping and restarting Electron; renderer changes generally use Vite hot updates.

| Command                               | Purpose                                                                                      |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| `task dev`                            | Run the full development stack with renderer hot updates.                                    |
| `task electron:quickdev`              | Run the reduced macOS arm64 development path, skipping binding generation and the wsh build. |
| `task preview`                        | Run the standalone component preview without Electron or backend services.                   |
| `task start`                          | Run Electron against existing frontend build output with backend dependencies.               |
| `task package`                        | Build and package the application into `make/`; requires staged release runtimes.            |
| `task check:ts`                       | Typecheck the frontend and Electron code.                                                    |
| `npm test -- --run`                   | Run the frontend Vitest suite once.                                                          |
| `go test ./pkg/...`                   | Run Go package tests.                                                                        |
| `npm --prefix mcp-kron-term run test` | Build and test the MCP bridge.                                                               |
| `npm --prefix website run build`      | Build the product website.                                                                   |
| `npm --prefix docs run build`         | Build the documentation site.                                                                |

Follow [AGENTS.md](./AGENTS.md) and the nearest directory instructions when changing code. Do not edit generated RPC
bindings or `frontend/types/gotypes.d.ts`; update the Go definitions and run `task generate`. Do not run `go build`
inside individual subpackages.

## Repository map

The desktop uses Electron, React 19, TypeScript, Jotai, and Go services. Hermes runs behind the managed agent bridge;
`mcp-kron-term` exposes workspace and computer tools to external MCP clients.

| Path                            | Responsibility                                                 |
| ------------------------------- | -------------------------------------------------------------- |
| `frontend/app/`                 | Workspace layouts, blocks, views, state, and the KronOS shell. |
| `frontend/hermes/`              | Embedded Hermes conversation and settings UI.                  |
| `emain/`                        | Electron lifecycle, IPC, native bridges, and managed runtimes. |
| `pkg/`, `cmd/`                  | Go services, PTYs, SSH, persistence, RPC, and the wsh CLI.     |
| `agents/hermes/`                | Hermes plugins, tool adapters, delegation, and native harness. |
| `mcp-kron-term/`                | Workspace and computer-use MCP server.                         |
| `integrations/`                 | Editor and runtime adapters with separate setup and licensing. |
| `audio-engine/`, `desktop-pet/` | Optional speech pipeline and companion window content.         |
| `mobile/`                       | iPhone Labs client and phone-control bridge.                   |
| `website/`, `docs/`             | Product website and Docusaurus documentation.                  |
| `video/`                        | Product demos and video production projects.                   |

KronOS builds on Wave Terminal 0.14.3. The Go module `github.com/wavetermdev/waveterm`, `waveai:*`, `.waveterm`,
and other Wave identifiers remain where compatibility requires them. KronosCode is retired; remaining package paths
are legacy compatibility code. Embedded sibling repositories such as `kronoscoder/`, `third_party/`, and
`UI-TARS-desktop/` are separate projects.

## Documentation and support

- [User documentation](https://ahmedalsadi-1.github.io/kronos-releases/docs/)
- [Build and debugging guide](./BUILD.md)
- [Repository instructions](./AGENTS.md)
- [MCP bridge](./mcp-kron-term/README.md)
- [Roadmap](./ROADMAP.md)
- [Video production guide](./video/README.md)
- [Motion designer guide](./docs/motion-designer/START-HERE.md), [assets](./docs/motion-designer/ASSETS.md), and
  [media inventory](./docs/motion-designer/assets.csv) (includes historical branch handoff instructions)
- [Discord](https://discord.gg/XfvZ334gwU)

## License and attribution

The host repository includes the [Apache License 2.0](./LICENSE). See [NOTICE](./NOTICE),
[ACKNOWLEDGEMENTS.md](./ACKNOWLEDGEMENTS.md), and [third-party notices](./THIRD_PARTY_NOTICES.md).
Integrated runtimes, vendor artifacts, and nested projects retain their own licenses; the host license does not
relicense them.
