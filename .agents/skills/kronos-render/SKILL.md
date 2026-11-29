---
name: kronos-render
description: Edit images through the existing KronOS agent account or operate ComfyUI render jobs, tracking prompt IDs, inspecting output images and canceling exact jobs. Use for KronRender and ComfyUI tasks.
---

# Render jobs

For image edits through the existing KronOS agent account, discover `kronrender_` tools. This uses the installed ChatGPT/Codex image provider with the existing sign-in and its dedicated image model, independently of the chat model and ComfyUI. Do not change provider settings or fall back to another service without a user request.

1. Inspect the actual selection and source images. Call `kronrender_edit_canvas` with the exact nodeIds, requested prompt, and supported aspectRatio. This exports the native composition directly to the agent image provider and returns a running job ID; it does not place an image yet.
2. Poll `kronrender_job` with that exact ID. Do not submit duplicate jobs while waiting. A failed job is a provider failure, not permission to switch services. Jobs expire on app restart or bounded cache eviction.
3. A completed job includes the real output image. Inspect the requested change and the details the user asked to preserve. State any visible identity/detail differences; never claim pixel-perfect preservation without evidence.
4. Place an accepted result with `kronrender_place_on_canvas` and its exact job ID. Preserve the source, verify placement, and save with `workspace_design_save`. Use `kronrender_cancel` only for the requested workspace-owned job.

For explicit ComfyUI workflows, follow the existing path below.

Discover `comfyui_` schemas through `tool_search` (`kronterm_tool_search` in KronOS Agent). Pi uses `call_kronos_tool` for tools outside its direct set. These are the current image-render APIs; do not assume planned KronRender, video, Blender or Designer APIs exist. If the requested renderer is different, discover its actual tools and report any missing route.

1. Call `comfyui_status` for the intended local service. Inspect readiness, installed node types and recent workspace renders. Retain the same origin across the job. Do not redirect to a cloud renderer or unrelated service after a local failure.
   For a selected canvas composition, call `comfyui_prepare_canvas` with the supplied nodeIds, or omit them for the current selection. It exports the real drawings/images in their relative positions and uploads one PNG to the local engine. Inspect the returned image and use its exact inputImage in a compatible workflow. This works for KronOS Agent and Pi through the same scoped bridge; no cloud image service is required.
2. Obtain the requested workflow in **API format**, keyed by node ID with class_type and inputs. A UI graph with nodes/links is not this format. Use a supplied export or an observed existing workflow. Check node types, models, assets, dimensions and output nodes against the installed service. Status alone may not provide complete parameter schemas; obtain those through available service/editor tools or request the missing API export. Never guess custom node inputs or checkpoint filenames.
3. Call `comfyui_submit` with the API workflow when rendering is authorized. Retain the returned prompt ID. Submission is queued work, not a finished image.
4. Use `comfyui_job` with id and the same origin to inspect queue/running/error/completion state. Wait according to the current state using bounded checks; do not resubmit while waiting. Inspect node errors when it fails.
5. Pass an exact output reference from that job to `comfyui_image`: id plus image:{filename,subfolder,type}. Inspect the returned image visually for requested content, composition and artifacts. Do not invent filenames, assume the first output is the final deliverable, or describe an unseen image as verified.
   To put an inspected output back on the canvas, call `comfyui_place_on_canvas` with the same origin, job id and image reference. It checks workspace ownership and creates an undoable image frame without replacing the input objects. Verify the canvas and save it with `workspace_design_save`.
6. If cancellation is requested, `comfyui_cancel` targets that exact workspace prompt ID. Inspect its state afterward; do not cancel all jobs or another workspace's work.

A timeout after submit may have queued a render. Reconcile recent workspace jobs before submitting again. Report the prompt ID and uncertainty if the result cannot be resolved. Preserve the original graph and assets when repairing a failed render, then make only the needed change.

Completion includes the verified image/output reference, job identity and any remaining quality issue. Previewing an image does not imply it was exported, saved to a requested host path, attached to Designer or published. Discover and verify those separate steps when requested.
