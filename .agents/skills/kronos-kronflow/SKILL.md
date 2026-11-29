---
name: kronos-kronflow
description: Build, edit, validate and debug KronFlow n8n automation graphs using live node schemas, versioned edits and execution outputs.
---

# KronFlow

KronFlow is the n8n graph engine. Macro's `workflow_run` is a different engine. Discover `n8n_` schemas with `tool_search` (`kronterm_tool_search` in KronOS Agent). Pi invokes tools outside its direct set with `call_kronos_tool` and the exact discovered name and arguments. All calls retain the owning workspace/tab; an editor need not be visible. Tool availability does not prove the backend is ready.

## Choose the operation

| Intent                     | Tools and required context                                                                                 |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Check readiness            | `n8n_status`, which does not start the service                                                             |
| Resolve existing graph     | `n8n_list_workflows`, then `n8n_get_workflow` with an explicit workflowId                                  |
| Discover node capabilities | `n8n_search_nodes` with a short query, then `n8n_get_node` with the returned exact nodeType                |
| Bind a workspace widget    | `n8n_list_workspace_widgets`; copy its blockId into the node parameters defined by its live schema         |
| Create                     | `n8n_create_workflow` with name and edits for a real graph, or task for the existing Hermes Agent template |
| Edit                       | `n8n_edit_workflow` with workflowId, freshly observed expectedVersionId and edits                          |
| Validate                   | `n8n_validate_workflow` with workflowId                                                                    |
| Execute                    | `n8n_run_workflow` only when the task authorizes the graph's effects                                       |
| Inspect result             | `n8n_get_executions`, then `n8n_get_execution` with workflowId and exact executionId                       |
| Organize                   | `n8n_organize_workflows`; folder removal retains workflows                                                 |

Read each node's parameters, credential types, input/output connectors and typeVersion before constructing it. Preserve IDs, names and unrelated branches from the latest graph. A graph edit batch accepts add-node, move-node, remove-node, rename-node, update-node, connect and disconnect. Added nodes need id, name, exact type, typeVersion, position [x,y] and parameters. Connectors use node names, port (default main), and zero-based output/input indices. Use the actual schema for optional fields. Preserve existing parameters when updating a node; do not assume a shallow partial update is safe.

For create with edits, the initial manual trigger is named Start. Add and connect the requested nodes in that save. For an existing workflow read first, then save one coherent batch. A version conflict requires reading and merging again. Never overwrite a newer graph or discard unsaved editor work to make a save pass.

## Validate and prove execution

1. Read the saved graph back and validate it. Report schema/connector failures and repair the specific nodes.
2. For expressions, inspect actual upstream execution outputs before mapping fields. Do not invent data paths or credential IDs. Let the user configure credentials through the app when absent.
3. A save request does not authorize sending mail, publishing, deleting data, scheduling or triggering external systems. When execution is authorized, run once and retain the workflow and execution IDs.
4. Inspect execution detail, including per-node outputs/errors and the expected downstream result. A valid graph or accepted run is not evidence of success.
5. On timeout, inspect execution history before retrying. If external effects are uncertain, reconcile them rather than rerunning the whole graph.

`n8n_run_agent` starts a bounded Hermes workflow worker, not a graph execution. Use only when delegation is available and appropriate to the request; include the exact workflow, input, expected evidence, timeout and assigned computer identity/generation when applicable. A worker must not recursively invoke itself. The parent verifies its result.

Retain owner, workflowId, versionId, executionId, verified node outputs, unresolved errors and next action across handoffs. Completion states whether the graph was saved, validated, executed and verified; those are separate claims.
