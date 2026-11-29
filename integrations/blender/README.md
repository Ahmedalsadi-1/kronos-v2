# Blender on the KronOS canvas

One managed Blender process owns the project, selection, geometry, materials, animation and native undo history.
The default Blender surface draws evaluated geometry directly into a transparent WebGL canvas. It has no app title
bar, window border or background. Assets can also be placed individually while sharing that Blender process.

Move, rotate and scale use native Blender transforms. Selection synchronizes with Blender. Transform, project, section
and tool controls live in the existing Layers sidebar above Widget window controls. Chat and Bots use icon-only tabs.
Blender assets have no rectangular selection frame. A small Blender caption remains available for native canvas dragging.
The render viewport expands beyond the asset's original slot and is bounded only by the visible workspace. Empty
viewport space passes pointer input through to the canvas. Native editor sections retain Blender's specialized tools.

## Runtime and transport

The executable is resolved from `KRONOS_BLENDER_BINARY`, `/Applications/Blender.app`, or
`~/.kronterm/runtimes/blender-poc/Blender.app`. Blender is not bundled. The desktop adapter is included in packaging
configuration; a packaged application has not been verified.

Embedded mode keeps managed native windows below the macOS desktop and removes their Dock presence. The native
capture helper selects exact process/window identities and captures native menus as well as editor contents.
Workspace, scene, mode, editor and region controls use Blender's registered runtime interfaces. Operators, panels,
menus, UI lists and toolbar entries are discovered from the running Blender, including enabled extensions.

The host uses authenticated loopback transport, bounded messages and exact window ownership. Electron IPC accepts
only trusted main frames. There is no arbitrary Python evaluation operation. Python networking uses a nonblocking
main-thread timer. Closing the owning renderer stops its managed engine. Saved native sections resolve stable
descriptors after native pointer identities expire.

For a standalone native-editor transport demonstration:

```sh
node integrations/blender/host.mjs --port 5186
```

The printed private connection file contains the local viewer token. The Electron renderer never receives this token.

## Verified capabilities and limits

Runtime probes used official Blender 4.5.16 LTS on macOS arm64:

- Native category/variant switching and capture: 16 standalone editor categories plus Shader, Geometry Nodes,
  Compositor, UV and Timeline variants. Top Bar and Status Bar are handled as global regions.
- Registered inventory: 2,390 operators, 1,242 panels, 567 menus, 37 UI lists and 439 toolbar/context entries.
  Registration establishes availability; these counts do not certify execution of every tool.
- Evaluated Cube geometry, cached geometry responses, native object selection, transform preview/commit and native undo.
- Native menu/submenu capture from a managed window below the desktop.
- Automated bridge, window mapping, transport, section restoration, coordinate and IPC boundary checks.

The transparent geometry surface supports evaluated mesh-convertible objects, instances, lines and points. Materials
currently use constant Principled color, roughness and metalness; it does not reproduce Blender shader graphs or render
fidelity. Unsupported object types report `native-editor-required`. Native specialized editors remain necessary for
those types and advanced tools. Scene export is bounded to 2,000 objects, 100,000 triangles and 12 MiB per response;
oversized scenes produce an explicit error.

The transparent geometry surface and Layers sidebar Project/Sections controls have been visually verified in the
actual desktop canvas. Screenshots: `output/blender-sections/canvas-controls-final.jpg` and
`output/blender-sections/canvas-sections-final.jpg`. Adaptive overflow, the native drag caption and suppression of rectangular selection chrome have targeted automated
coverage; their latest live desktop regression check remains pending. The complete Blender interface has not yet been
translated into canvas-native controls. Native
blocking dialogs, initial launch flashes, Mission Control, IME, clipboard, file drops and hardware tablet workflows
remain unverified. Native pen forwarding exists but has not been validated with physical hardware. Cross-engine data
exchange with KronRender and KronFlow is not implemented by this adapter.

## Validation

```sh
python3 -B -m unittest discover -s integrations/blender -p 'test_*.py'
node --test integrations/blender/host.test.mjs integrations/blender/sections.test.mjs integrations/blender/surface.test.mjs
npx vitest run frontend/app/view/blenderproject emain/blender-workspace.test.ts frontend/app/tab/os-pen-editor-bridge.test.ts --maxWorkers=2
npm run check:ts
```

Native capture requires existing macOS Screen Recording access. Pen forwarding checks existing Accessibility access;
it does not grant permissions automatically.

## Shared agent control

KronOS Agent and KronOS Pi share ten `blender_` tools and the `kronos-blender` skill from
`.agents/skills/kronos-blender/SKILL.md`. Discovery routes Blender tasks to this exact skill.
The main-process bridge resolves the caller's owning tab and reuses the same WebContents-owned engine as canvas IPC.
No agent launch/focus/stop tool exists, and an unopened canvas project produces a missing-session error.
Sandbox, Hybrid, web-fullscreen and restricted delegation scopes cannot use the local Blender tools.

State, evaluated scene, catalog, selection, transforms, registered operators, editor controls and editor previews use
existing canvas operations. `blender_run_python` executes bpy inside that engine for capabilities beyond typed controls;
JSON results and captured output are bounded. Scripts record native undo for supported scene changes; errors may leave
partial changes and filesystem writes are not undoable. Timeouts do not cancel Blender computation. Never replay an
uncertain mutation automatically. Native operator `invoke: false` executes with supplied properties instead of opening
interactive native UI. Complex materials/hair/volumes retain the existing canvas-viewer limitations.
