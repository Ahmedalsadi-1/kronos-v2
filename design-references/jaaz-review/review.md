# Jaaz: actual UI and shared-canvas integration

Actual UI captures and source inventory for upstream revision 145dd85067be77e36d400637a595e19a7b07c77a. Captured November 20-21, 2026. Upstream source was run separately; KronOS application code has not been changed. Captures cover the available public UI, not the private hosted edition. Cloud generation, account publishing and Electron-only lifecycle dialogs were not exercised.

## Proposed fit

Keep one KronOS canvas containing design widgets, KronRender graphs, KronFlow graphs and media objects. Adapt Jaaz selection, media insertion and focus operations to that world. Retain its creative composer, tool picker, workflow parameter forms and media tools. The mapping below is a proposal, not a completed integration.

Creative selection -> Jaaz prompt/reference -> KronRender or configured cloud tool -> shared media object -> optional KronFlow automation. KronFlow arrows remain executable connections; drawn storyboard arrows are visual context until explicitly bound.

## Capability inventory

| Surface | Actual capability | Evidence and limits | Proposed place in KronOS |

|---|---|---|---|

| [Canvas and drawing](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/canvas/menu/CanvasToolMenu.tsx) | Hand, selection, rectangle, ellipse, arrow, line, freehand, text, image; zoom presets and fit. | Verified in running UI; drawings and selection exercised. | Use the current KronOS canvas, camera and object identity. Adapt Jaaz canvas calls to the host. |

| [Image selection](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/canvas/pop-bar/CanvasPopbar.tsx) | Add to chat; selected images become references with dimensions and file identity. | Popup source verified; image workflow capture included when available. | Contextual action on selected KronOS media objects; attach stable asset references. |

| [Multi-object selection](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/canvas/pop-bar/CanvasMagicGenerator.tsx) | Magic Generate appears with two or more selected elements; exports the composition as an image, up to 2048px. | Verified with two drawn objects. Execution requires Jaaz cloud authentication in this checkout. | Rasterize the chosen shared-canvas objects and invoke Jaaz magic service; a KronRender alternative needs a new adapter. |

| [Creative composer](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/chat/ChatTextarea.tsx) | Text prompt; upload/paste/drop images; aspect ratios auto, 1:1, 4:3, 3:4, 16:9, 9:16; quantity 1-30; send and cancel. | Controls verified. Provider generation not executed. | Keep the original creative controls in a canvas-scoped panel using current selection and workspace assets. |

| [Model and tool picker](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/chat/ModelSelectorV3.tsx) | Image, Video, Text tabs; Auto mode; multiple image/video tools and one text model. | Picker verified; no configured credentials, so available models are empty. | Original picker should discover connected KronRender workflows and enabled cloud providers. |

| [Creative sessions](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/chat/Chat.tsx) | New Chat, session dropdown, saved history; resizable chat panel. | Empty session UI verified; stored session/data paths source inspected. | Scope Jaaz creative sessions to the workspace and allow existing KronOS panel presentations. |

| [Agent output](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/chat/Message/Regular.tsx) | Streaming responses; thinking display; plan cards; tool arguments/results, progress and tool confirmations; image and mixed media messages; go-to-image. | Components and event handlers source inspected. No fabricated agent run or provider calls. | Focus the corresponding real media object and show job progress in current canvas activity. Preserve tool confirmations. |

| [Images and video objects](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/canvas/CanvasExcali.tsx) | Generated images are inserted as editable canvas objects; videos use embeddable objects and playback controls. | Event handlers/player source inspected. No video generation performed. | Insert generated assets into the same world as design widgets and workflow nodes, using host objects and existing media widgets. |

| [Media Library](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/material/MaterialManager.tsx) | Folder tree; My Assets; refresh; grid/list views; previews; file size, path, modified time, dimensions, PNG metadata/model badges; add images to chat. | Actual empty library screen captured. File preview and metadata logic source inspected. | Original library content can occupy the current canvas library surface and reuse the workspace asset store. |

| [Asset export](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/canvas/CanvasExport.tsx) | One selected image exports PNG; one video exports MP4; multiple/mixed assets export ZIP. | Export button verified; implementation source inspected; no media export tested. | Export selected shared-canvas media while retaining original files and provenance. |

| [Project home](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/home/CanvasList.tsx) | Project cards/thumbnails, prompt entry, open/rename/delete canvases. | Actual default project home captured. Destructive actions not exercised. | Associate creative projects with existing workspace identities and saved canvas scenes. |

| [ComfyUI connection](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/settings/ComfyuiSetting.tsx) | URL, running status, model discovery and desktop lifecycle controls. | Settings captured; current loopback ComfyUI reported Running. No start/stop/install/uninstall action taken. | Use the existing managed KronRender runtime and connection; one runtime owns lifecycle. |

| [Workflow tools](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/settings/ComfyuiWorkflowSetting.tsx) | Import ComfyUI API JSON; name/description; expose string/number/boolean node inputs with descriptions and required flags; list/edit/delete. | Imported bundled example into an unsaved dialog and exposed seed parameter. No workflow submitted or executed. | Register the existing KronRender workflows as Jaaz agent tools; retain native KronRender node editing. |

| [Providers](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/settings/dialog/providers.tsx) | API URL/key, models, disabled models, max tokens, add/delete custom providers and add models. | Actual provider settings and add-provider dialog captured; no credentials entered or settings saved. | Keep existing KronOS Settings; expose Jaaz-specific provider fields through its current integrations entry. |

| [Proxy settings](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/settings/dialog/proxy.tsx) | System, none or custom proxy; URL entry and save. | Actual screen captured. No settings saved. | Retain this capability through current Settings rather than replacing its implementation. |

| [Account and template sharing](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/chat/ShareTemplateDialog.tsx) | Login, account menu, balance/recharge; template name and cover selection; remote template publishing. | Login dialog verified; account/template components source inspected. No login, recharge or publishing. | Explicit provider/account integration. Template publishing remains a distinct cloud action. |

| [Knowledge](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/knowledge/Knowledge.tsx) | Search, pagination, preview and enable/disable knowledge entries from Jaaz cloud; editor component also exists. | Route captured with failed cloud fetch and empty state. Source points to authenticated cloud API. | A knowledge panel can link project briefs and references, but local KronOS knowledge support would be new work. |

| [Agent Studio](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/agent_studio/AgentStudio.tsx) | Separate React Flow graph, two initial agent cards, connection wiring, local graph persistence and prompt inspector. | Actual route captured. Add Knowledge, Add Tool and Add Handoff buttons have no handlers; not a complete execution builder. | If retained, connect it to the existing Hermes/KronFlow execution model; do not imply the unfinished controls already work. |

| [Appearance and auxiliary UI](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/react/src/components/TopMenu.tsx) | Light/dark mode, language menu, login/install/update/uninstall dialogs and notification components. | Light and dark UI captured; auxiliary components source inspected. Electron-only dialogs not exercised. | Follow host theme/language; map runtime notifications into existing KronOS surfaces. |

## Integration seams

- Canvas adapter: replace the dependency on Excalidraw APIs with host operations for selection, selected-object rendering, media insert/focus and persistence. Preserve one camera and existing block identity.

- Runtime adapter: retain Jaaz backend/session/tool events initially; bind generated results to workspace and creative-session IDs. Reusing the Hermes runtime instead would be a separate compatibility task.

- Render adapter: point Jaaz workflow execution to managed KronRender. Import API-format workflows and expose their actual inputs; retain the current native node editor.

- Workflow adapter: add explicit KronFlow actions for creative tasks, wait/status and returned asset references. Scheduling and export/distribution can then use the existing workflow engine.

- Settings adapter: keep KronOS Settings implementation; add Jaaz configuration in its established integrations area.

- Cloud features: preserve explicit provider authentication and distinguish unavailable cloud endpoints. Magic Generate currently calls Jaaz cloud; a local substitute requires implementation, not just changing the UI.

## Upstream tool registry

The source registers GPT Image 1, Imagen 4, Recraft v3, Ideogram 3 Balanced, Flux Kontext Pro/Max, Midjourney, Seedream 3, Seededit 3, Seedance v1/Pro/Lite (text-to-video and image-to-video), Hailuo 02, Kling v2.1 Standard and Veo3 Fast, across Jaaz/Replicate/Volces providers, plus dynamic ComfyUI workflow tools and write_plan. These are registered adapters in this revision, not claims that each hosted model remains available or has been tested. Flux 1.1 Pro has a source file but its registry entry is commented out.

[Registry](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/server/services/tool_service.py)

## Source-use constraint

[Current upstream LICENSE](https://github.com/11cafe/jaaz/blob/145dd85067be77e36d400637a595e19a7b07c77a/LICENSE) explicitly requires a commercial license for source modification and commercial embedding/redistribution, and addresses UI/UX reuse. This review does not establish that KronOS has that permission. Source integration needs the applicable permission before proceeding.

## Actual screenshots

### 1. Original home (narrow view)

Original project picker and prompt entry.

![Original home (narrow view)](/Users/albsheralsadi/kronterm/design-references/jaaz-review/01-home.jpg)

### 2. Canvas, drawing toolbar and creative chat

Unmodified upstream canvas with bottom drawing tools, zoom, sessions, prompt, model picker, ratio and quantity.

![Canvas, drawing toolbar and creative chat](/Users/albsheralsadi/kronterm/output/playwright/jaaz-review/12-canvas-desktop.png)

### 3. Multi-object Magic Generate

Two shapes were drawn and selected in the original app. This is the real contextual popup.

![Multi-object Magic Generate](/Users/albsheralsadi/kronterm/design-references/jaaz-review/06-magic-selection.jpg)

### 4. Image, Video and Text picker

Actual empty provider state; tools are registered only when configured.

![Image, Video and Text picker](/Users/albsheralsadi/kronterm/design-references/jaaz-review/03-model-picker.jpg)

### 5. Aspect ratio menu

All six original ratio options.

![Aspect ratio menu](/Users/albsheralsadi/kronterm/design-references/jaaz-review/04-aspect-ratio.jpg)

### 6. Generation quantity

Original quantity slider; source limit is 30.

![Generation quantity](/Users/albsheralsadi/kronterm/design-references/jaaz-review/05-quantity.jpg)

### 7. Providers and local ComfyUI

Full desktop settings sidebar and provider content. No keys entered or settings saved.

![Providers and local ComfyUI](/Users/albsheralsadi/kronterm/output/playwright/jaaz-review/16-settings-desktop.png)

### 8. Workflow import

Original API JSON import dialog.

![Workflow import](/Users/albsheralsadi/kronterm/design-references/jaaz-review/08-workflow-import.jpg)

### 9. Expose workflow node inputs

Bundled upstream example loaded into the dialog, with seed exposed. It was not submitted.

![Expose workflow node inputs](/Users/albsheralsadi/kronterm/design-references/jaaz-review/09-workflow-inputs.jpg)

### 10. Add provider

Original provider presets and API configuration dialog.

![Add provider](/Users/albsheralsadi/kronterm/design-references/jaaz-review/10-add-provider.jpg)

### 11. Proxy configuration

Original System Proxy screen; supports none/custom modes as well.

![Proxy configuration](/Users/albsheralsadi/kronterm/output/playwright/jaaz-review/17-proxy.png)

### 12. Media Library

Real empty asset collection, with folder browser and grid/list controls.

![Media Library](/Users/albsheralsadi/kronterm/output/playwright/jaaz-review/15-library.png)

### 13. Agent Studio

Real unfinished graph interface; add buttons are placeholders in this revision.

![Agent Studio](/Users/albsheralsadi/kronterm/output/playwright/jaaz-review/13-agent-studio.png)

### 14. Knowledge

Actual unavailable cloud-backed knowledge list, including failure notification.

![Knowledge](/Users/albsheralsadi/kronterm/output/playwright/jaaz-review/14-knowledge.png)

### 15. Image reference upload

Imported a screenshot of Jaaz itself as a local reference; no generated results are simulated.

![Image reference upload](/Users/albsheralsadi/kronterm/output/playwright/jaaz-review/19-image-reference-upload.png)
