---
name: kronos-macro
description: Build and manage durable KronOS Macro workflows with explicit widget/computer targets, graph dependencies, saved revisions, schedules and execution evidence.
---

# Macro

Discover `workflow_runs` and `workflow_run` schemas through `tool_search` (`kronterm_tool_search` in KronOS Agent). Pi invokes additional tools via `call_kronos_tool`. Macro's durable local workflow engine is separate from KronFlow's n8n graph and from saved routines. Use the engine named by the user or attached task. If ambiguous, inspect the selected workflow before choosing.

Start with `workflow_runs` to inspect definitions, durable runs, progress, questions and evidence. Reuse the intended workflow/run. Resolve exact workspaceId, tabId, blockIds, environment and, where applicable, computerId or repository. Targets are pinned to the task owner; current foreground focus does not replace them. Browser/code work needs the repository and browser block; computer/VM work needs the assigned computer. Never substitute host input for guest control.

## Authoring and execution

| Intent                        | workflow_run action and semantics                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| Save a draft                  | save-definition with definition; no execution or schedule                           |
| Update a definition           | update-workflow with observed expectedVersion; retain unrelated nodes               |
| Create a run                  | create with requested target, parameters and steps/graph; inspect the resulting run |
| Start or resume               | start/resume with exact runId and existing authorization                            |
| Pause or cancel               | pause/cancel with exact runId; inspect terminal/paused state                        |
| Reuse a saved definition      | instantiate with exact workflowId and parameters; inspect before starting           |
| Preserve a successful run     | save with its exact runId; verify the resulting saved workflow                      |
| Record evidence               | evidence with exact runId and applicable stepId, label and value                    |
| Reconcile interrupted effects | reconcile using current runId, questionId and supported resolution                  |

Follow the live schema for required fields per action. Graph version is 1. Node kinds are agent, terminal, browser, computer, widget, review and launch; edges bind exact node IDs. Text inputs/outputs and sourcePort/targetPort preserve output dependencies. Do not flatten dependent steps into unrelated prompts. Launch views are term/web/preview. Engine values kronoscode/computer are compatibility execution profiles, not new independent backends or a separate Vy agent.

Inspect the saved graph/revision before changes. update-workflow, delete-workflow and restore-workflow require expectedVersion; a conflict requires rereading and merging. Definition revisions, execution run IDs and checkpoint IDs have different roles. Do not guess them or silently replace an active workflow.

## Schedule and recover

Use upsert-schedule only for a requested schedule. It needs a saved workflowId, conversationId, IANA timezone, intervalMinutes, startAt in Unix **milliseconds**, enabled and missedRunPolicy (skip or run-once). The host must be running. Retain scheduleId for later changes/deletion; do not claim a schedule fired merely because it saved. Use delete-schedule for the exact selected schedule. Inspect the resulting schedule and runs.

For an interrupted mutation, inspect the run's current question and evidence. Reconcile with resolution=completed only after observing the external result; use retry only after establishing that replay will not duplicate effects. Never resume/recreate the whole run as a timeout workaround. Cancellation and pause must remain visible.

Each executing step carries exact targets, input dependencies, success criteria and evidence. Completion names the run, actual state, verified outputs and any unresolved question; queued, running and saved are not completed.
