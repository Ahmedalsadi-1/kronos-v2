# TipTour and the offline computer selector

Reviewed upstream commit `c1d2731766ba21160b9b9f7d5178c3ad3bb5e055` on 2026-11-21.

## What upstream actually provides

- `TipTour/Perception`: local accessibility, browser geometry, OCR/CoreML detection and a target cache.
- `TipTour/Jev/JevClient.swift`: **hosted** TypeSafe `jev-latest` decisions at `https://api.typesafe.ai/v1/systemone`. This is not an offline model.
- `TipTour/Jev/JevGrounding.swift`: deduplicated IDs, a bounded candidate pool, explicit “none” choice, and conversion of answers into concrete target decisions.
- `TipTour/Jev/JevPointerLoop.swift`: fresh observation per step, cancellation, app-change checks, at most 12 actions and a final observation. The shared engine executes and validates; the model does not directly inject input.
- `TipTour/Harnesses/TipTourHarnessServer.swift`: loopback HTTP interface at `127.0.0.1:19474`. `/v1/observe`, `/v1/visual-context`, `/v1/ground-target`, `/v1/act` and `/v1/action-history` are the external orchestrator boundary. It requires the running native TipTour app and its permissions.
- The Gemini voice provider shares the action engine. It is not required for the Jev loop.

Sources: [repository](https://github.com/milind-soni/tiptour-macos), [local harness contract](https://github.com/milind-soni/tiptour-macos/blob/c1d2731766ba21160b9b9f7d5178c3ad3bb5e055/docs/tiptour-agent-contract.md), [Jev client](https://github.com/milind-soni/tiptour-macos/blob/c1d2731766ba21160b9b9f7d5178c3ad3bb5e055/TipTour/Jev/JevClient.swift).

## KronOS implementation in this change

KronOS and Pi remain the task owners. Both discover the same MCP tools and read the same workflow guidance. The Codex subscription remains their configured online provider; local selection does not modify provider credentials.

| Layer | Implementation |
| --- | --- |
| Native observation and input | Existing `kron_computer_*` tools and native bridge |
| Offline selection readiness | `kron_computer_local_model_status` |
| Offline target selection | `kron_computer_choose_local_target` |
| Local inference | Installed Ollama at `127.0.0.1:11434`, `qwen2.5:1.5b` |
| Guidance | `.agents/skills/kronterm-tool-workflows/SKILL.md` |
| Presentation | Full computer keeps this chat in the native top-right island; closes sidebar, inspector, reviews and media presentation without destroying the underlying sessions |

The selector receives text only: task, app, exact observed candidate IDs/labels, observation time and successful history. It returns a constrained ID and click kind, or abstains. It does not claim execution or verified completion. Unknown IDs, inconsistent outputs, duplicate/reserved IDs and observations older than 60 seconds are refused. Requests stay on loopback, reject redirects, accept cancellation and time out. There is no automatic download or remote fallback.

This is an original adapter inspired by the upstream separation of decisions and execution. No Swift source, CoreML assets or TipTour binary have been copied into KronOS. TipTour's OCR/CoreML detection, pointer overlays and HTTP action harness are not integrated by this change. Its MIT license must be preserved if its source is subsequently vendored.

## Scope and limits

A 1.5B model is a lightweight candidate selector, not a full vision agent. It cannot see unlabeled images, plan complex tasks reliably, type replacement content or independently verify completion. KronOS/Pi should inspect ambiguous state and execute through their existing tools. A fully offline task also requires the owning agent's planner to use a local provider; enabling this selector alone does not make Codex offline.

Ollama and `qwen2.5:1.5b` were already installed on this machine. The local server was started for real inference tests with cloud disabled. The selector remains optional and readiness is reported independently of agent/provider readiness.

## Verification

- Running Electron app: opening Full computer closed the existing sessions sidebar and showed compact chat. A separate run with the Web media panel visible removed the media presentation and produced the 500 x 660 corner window. Sandbox/Hybrid remained in the selector.
- Real local inference: selected Settings and Downloads from their exact IDs; refused the absent Print control after the separate presence check. Warm fixture runs took roughly 0.3-0.8 seconds; cold selection took roughly 2.5 seconds. These small fixtures are not a general accuracy evaluation.
- Compiled shared MCP registry: both tools registered; local readiness returned true with the installed model.
- Complete MCP suite: 200 tests passed. Frontend typecheck passed. Targeted frontend tests cover panel dismissal, preserving draft identity, Canvas exclusion, and native mode transitions.
