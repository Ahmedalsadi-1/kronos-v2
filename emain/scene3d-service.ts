// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { app, ipcMain, type WebContents } from "electron";
import { createHash, randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { BlenderSceneSnapshot } from "../frontend/types/blender";
import type { Scene3dDocument, Scene3dRequest } from "../frontend/types/scene3d";
import { isScene3dPath, validateScene3d } from "../frontend/util/scene3d";
import { requestBlenderWorkspace } from "./blender-workspace";
import { TripoClient, validateTripoGlb } from "./tripo-client";
import { readTripoKey, tripoCredentialStatus, updateTripoCredential } from "./tripo-credentials";

const MaxSceneBytes = 16 * 1024 * 1024;
const MaxModelBytes = 64 * 1024 * 1024;
const JobStatuses = new Set([
    "submitting",
    "queued",
    "pending",
    "running",
    "success",
    "failed",
    "cancelled",
    "banned",
    "expired",
    "downloaded",
    "attached",
    "imported",
]);
const Locks = new Map<string, Promise<unknown>>();
const digest = (text: string) => createHash("sha256").update(text).digest("hex");
const Operations = new Set([
    "create",
    "blend_project",
    "tripo_blend_import",
    "read",
    "write",
    "tripo_status",
    "tripo_generate",
    "tripo_task",
    "tripo_import",
    "blend_import",
    "export_glb",
]);
type Job = { requestId: string; fingerprint: string; taskId?: string; status: string; modelPath?: string };

function taskModelPath(file: string, taskId: string) {
    return path.join(path.dirname(file), `${path.basename(file, ".kronos3d.json")}-${taskId}.glb`);
}

function reconcileAttachments(jobs: Job[], documents: Scene3dDocument[]): Job[] {
    return jobs.map((job) => {
        const matched =
            job.modelPath &&
            job.taskId &&
            documents.some((document) =>
                document.nodes.some(
                    (node) =>
                        node.kind === "model" &&
                        node.modelPath === job.modelPath &&
                        node.provenance?.provider === "Tripo" &&
                        node.provenance.taskId === job.taskId
                )
            );
        // An attached asset may later be deliberately deleted; journal history must not resurrect it.
        return job.status === "imported" || (job.status === "downloaded" && matched)
            ? { ...job, status: "attached" }
            : job;
    });
}

async function locked<T>(key: string, run: () => Promise<T>): Promise<T> {
    const previous = Locks.get(key) ?? Promise.resolve();
    const next = previous.catch(() => {}).then(run);
    Locks.set(key, next);
    try {
        return await next;
    } finally {
        if (Locks.get(key) === next) Locks.delete(key);
    }
}

export function scene3dPath(value: unknown): string {
    if (typeof value !== "string" || value.includes("\0") || !path.isAbsolute(value) || !isScene3dPath(value)) {
        throw new Error("Choose an absolute .kronos3d.json project path.");
    }
    return path.resolve(value);
}

async function readBounded(file: string): Promise<string> {
    const stat = await fs.lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MaxSceneBytes)
        throw new Error("Scene file is unavailable or too large.");
    const text = await fs.readFile(file, "utf8");
    if (Buffer.byteLength(text) > MaxSceneBytes) throw new Error("Scene file is too large.");
    return text;
}

async function atomicWrite(file: string, text: string) {
    const temporary = `${file}.${randomUUID()}.tmp`;
    try {
        await fs.writeFile(temporary, text, { flag: "wx", mode: 0o600 });
        await fs.rename(temporary, file);
    } finally {
        await fs.rm(temporary, { force: true });
    }
}

export async function readScene3d(file: string) {
    const text = await readBounded(scene3dPath(file));
    return { document: validateScene3d(JSON.parse(text)), revision: digest(text) };
}

export async function writeScene3d(file: string, document: unknown, revision?: unknown) {
    file = scene3dPath(file);
    const validated = validateScene3d(document);
    const text = JSON.stringify(validated, null, 2) + "\n";
    if (Buffer.byteLength(text) > MaxSceneBytes) throw new Error("Scene document is too large.");
    return locked(file, async () => {
        let current: string;
        try {
            current = await readBounded(file);
        } catch (error) {
            if (error.code !== "ENOENT") throw error;
        }
        if (current != null && digest(current) !== revision)
            throw new Error("Scene changed on disk. Reload before saving; your edits have been retained.");
        if (current == null && revision != null) throw new Error("Scene no longer exists. Save to a new project path.");
        const jobs = await jobsFor(file);
        const updatedJobs = reconcileAttachments(jobs, [
            validated,
            ...(current ? [validateScene3d(JSON.parse(current))] : []),
        ]);
        await fs.mkdir(path.dirname(file), { recursive: true });
        await atomicWrite(file, text);
        if (JSON.stringify(jobs) !== JSON.stringify(updatedJobs)) {
            await atomicWrite(`${file}.tripo-jobs.json`, JSON.stringify(updatedJobs));
        }
        return { document: validated, revision: digest(text) };
    });
}

async function jobsFor(file: string): Promise<Job[]> {
    try {
        const value = JSON.parse(await readBounded(`${file}.tripo-jobs.json`));
        if (!Array.isArray(value) || value.length > 200) throw new Error("Invalid Tripo job history.");
        const requests = new Set<string>();
        const tasks = new Set<string>();
        const jobs: Job[] = [];
        for (const job of value) {
            if (
                !job ||
                typeof job !== "object" ||
                Array.isArray(job) ||
                typeof job.requestId !== "string" ||
                !/^[\w-]{1,128}$/.test(job.requestId) ||
                requests.has(job.requestId) ||
                typeof job.fingerprint !== "string" ||
                !/^[a-f0-9]{64}$/.test(job.fingerprint) ||
                !JobStatuses.has(job.status) ||
                (job.taskId != null &&
                    (typeof job.taskId !== "string" || !/^[\w-]{1,128}$/.test(job.taskId) || tasks.has(job.taskId))) ||
                (job.taskId == null && job.status !== "submitting") ||
                (job.modelPath != null && (!job.taskId || job.modelPath !== taskModelPath(file, job.taskId))) ||
                (["downloaded", "attached", "imported"].includes(job.status) && !job.modelPath)
            ) {
                throw new Error("Invalid Tripo job history.");
            }
            requests.add(job.requestId);
            if (job.taskId) tasks.add(job.taskId);
            jobs.push({
                requestId: job.requestId,
                fingerprint: job.fingerprint,
                status: job.status,
                ...(job.taskId ? { taskId: job.taskId } : {}),
                ...(job.modelPath ? { modelPath: job.modelPath } : {}),
            });
        }
        return jobs;
    } catch (error) {
        if (error.code === "ENOENT") return [];
        throw error;
    }
}

async function knownJob(file: string, taskId: unknown) {
    if (typeof taskId !== "string" || !/^[\w-]{1,128}$/.test(taskId)) throw new Error("Invalid Tripo task ID.");
    const job = (await jobsFor(file)).find((j) => j.taskId === taskId);
    if (!job) throw new Error("This Tripo task does not belong to this scene project.");
    return job;
}

async function tripo() {
    const key = await readTripoKey();
    if (!key) throw new Error("Connect Tripo with your API key in Settings.");
    return new TripoClient(key);
}

export async function requestScene3d(
    sender: WebContents,
    input: Scene3dRequest,
    signal?: AbortSignal
): Promise<unknown> {
    if (!input || !Operations.has(input.operation) || !input.payload || typeof input.payload !== "object")
        throw new Error("Invalid scene operation.");
    const p = input.payload;
    signal?.throwIfAborted();
    if (input.operation === "tripo_status") return tripoCredentialStatus();
    if (input.operation === "blend_project") {
        const scene = (await requestBlenderWorkspace(sender, {
            operation: "scene",
            payload: {},
        })) as BlenderSceneSnapshot;
        if (!scene?.sessionId || !scene.sceneName) throw new Error("Open the existing Blend project first.");
        const file = path.join(
            app.getPath("userData"),
            "3d",
            `blend-${digest(`${sender.id}:${scene.sessionId}:${scene.sceneName}`).slice(0, 32)}.kronos3d.json`
        );
        try {
            await readScene3d(file);
        } catch (error) {
            if (error.code !== "ENOENT") throw error;
            await writeScene3d(file, {
                format: "kronos-scene-v1",
                name: "Blend generated assets",
                nodes: [],
                duration: 12,
                environment: { background: "#202323", exposure: 1, light: 3, grid: false },
            });
        }
        return { path: file, sessionId: scene.sessionId, sceneName: scene.sceneName, jobs: await jobsFor(file) };
    }
    if (input.operation === "create") {
        const file = path.join(app.getPath("documents"), "KronOS", "3D", `scene-${randomUUID()}.kronos3d.json`);
        const result = await writeScene3d(file, {
            format: "kronos-scene-v1",
            name: "Untitled scene",
            nodes: [],
            duration: 12,
            environment: { background: "#202323", exposure: 1.1, light: 2.8, grid: true },
        });
        return { ...result, path: file };
    }
    const file = scene3dPath(p.path);
    if (input.operation === "read") {
        const result = await readScene3d(file);
        const jobs = reconcileAttachments(await jobsFor(file), [result.document]);
        return {
            ...result,
            jobs: jobs.map(({ requestId, taskId, status, modelPath }) => ({ requestId, taskId, status, modelPath })),
        };
    }
    if (input.operation === "write") return writeScene3d(file, p.document, p.revision);
    await readScene3d(file);
    if (input.operation === "tripo_generate") {
        if (typeof p.requestId !== "string" || !/^[\w-]{1,128}$/.test(p.requestId))
            throw new Error("A stable request ID is required to submit Tripo once.");
        return locked(file, async () => {
            const jobs = await jobsFor(file);
            const fields = {
                prompt: p.prompt as string,
                imageUrl: p.imageUrl as string,
                model: p.model as string,
                texture: p.texture as boolean,
                faceLimit: p.faceLimit as number,
            };
            const fingerprint = digest(JSON.stringify(fields));
            const prior = jobs.find((j) => j.requestId === p.requestId);
            if (prior) {
                if (prior.fingerprint !== fingerprint)
                    throw new Error("Request ID was already used with different generation settings.");
                if (prior.taskId) {
                    const { taskId, status, progress } = await (await tripo()).task(prior.taskId, signal);
                    return { taskId, status, progress };
                }
                throw new Error(
                    "The previous submission outcome is uncertain. Check your Tripo account before creating another request."
                );
            }
            if (jobs.length >= 200) throw new Error("This project has reached its saved Tripo task limit.");
            const client = await tripo();
            const job: Job = { requestId: p.requestId as string, fingerprint, status: "submitting" };
            jobs.push(job);
            await atomicWrite(`${file}.tripo-jobs.json`, JSON.stringify(jobs));
            // Retain the submission marker even on a network timeout: retrying may spend credits twice.
            const task = await client.generate(fields, signal);
            job.taskId = task.taskId;
            job.status = task.status;
            await atomicWrite(`${file}.tripo-jobs.json`, JSON.stringify(jobs));
            return task;
        });
    }
    if (input.operation === "tripo_task") {
        const job = await knownJob(file, p.taskId);
        const { taskId, status, progress } = await (await tripo()).task(job.taskId, signal);
        return { taskId, status, progress };
    }
    if (input.operation === "tripo_import")
        return locked(file, async () => {
            const job = await knownJob(file, p.taskId);
            const modelPath = taskModelPath(file, job.taskId);
            const jobs = await jobsFor(file);
            const existing = await fs.lstat(modelPath).catch((error) => {
                if (error.code === "ENOENT") return null;
                throw error;
            });
            if (existing) {
                if (!existing.isFile() || existing.isSymbolicLink() || existing.size > MaxModelBytes) {
                    throw new Error(
                        "Existing Tripo output is unavailable or too large; preserve it and choose a new project."
                    );
                }
                const bytes = await fs.readFile(modelPath);
                if (bytes.byteLength > MaxModelBytes) throw new Error("Existing Tripo output is too large.");
                validateTripoGlb(bytes);
            } else {
                if (["attached", "imported"].includes(job.status)) {
                    throw new Error(
                        "The attached Tripo asset was removed from disk. Restore it explicitly before importing again."
                    );
                }
                const client = await tripo();
                const task = await client.task(job.taskId, signal);
                if (task.status !== "success" || !task.modelUrl)
                    throw new Error("Tripo has not produced a downloadable model yet.");
                const bytes = await client.downloadModel(task.modelUrl, signal);
                validateTripoGlb(bytes);
                await fs.writeFile(modelPath, bytes, { flag: "wx", mode: 0o600 });
            }
            const record = jobs.find((j) => j.taskId === job.taskId);
            record.modelPath = modelPath;
            record.status = ["attached", "imported"].includes(record.status) ? "attached" : "downloaded";
            await atomicWrite(`${file}.tripo-jobs.json`, JSON.stringify(jobs));
            return { path: modelPath, taskId: job.taskId };
        });
    if (input.operation === "tripo_blend_import")
        return locked(file, async () => {
            const job = await knownJob(file, p.taskId);
            const modelPath = taskModelPath(file, job.taskId);
            if (job.modelPath !== modelPath)
                throw new Error("Download this Tripo model before importing it into Blend.");
            const scene = (await requestBlenderWorkspace(sender, {
                operation: "scene",
                payload: {},
            })) as BlenderSceneSnapshot;
            if (!p.sessionId || p.sessionId !== scene.sessionId || p.sceneName !== scene.sceneName)
                throw new Error(
                    "The Blend project changed. Return to the original project before importing this model."
                );
            const stat = await fs.lstat(modelPath);
            if (!stat.isFile() || stat.isSymbolicLink() || stat.size > MaxModelBytes)
                throw new Error("Tripo model is unavailable.");
            validateTripoGlb(await fs.readFile(modelPath));
            const result = (await requestBlenderWorkspace(sender, {
                operation: "run_python",
                payload: {
                    code: `import bpy
assert bpy.context.scene.name == ${JSON.stringify(scene.sceneName)}, "Blend scene changed before import"
task_id = ${JSON.stringify(job.taskId)}
objects = [o for o in bpy.context.scene.objects if o.get("kronos_tripo_task") == task_id]
if not objects:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=${JSON.stringify(modelPath)})
    objects = [o for o in bpy.data.objects if o not in before]
    for obj in objects:
        obj["kronos_tripo_task"] = task_id
for obj in bpy.context.selected_objects:
    obj.select_set(False)
for obj in objects:
    obj.select_set(True)
meshes = [o for o in objects if o.type == "MESH"]
if meshes:
    bpy.context.view_layer.objects.active = meshes[0]
result = {"objects": [o.name for o in objects], "taskId": task_id}
`,
                },
            })) as { ok: boolean; result?: { objects: string[]; taskId: string } };
            if (!result?.ok || !result.result?.objects?.length)
                throw new Error("Blend could not import the model. Check the existing project before retrying.");
            const jobs = await jobsFor(file);
            jobs.find((value) => value.taskId === job.taskId).status = "attached";
            await atomicWrite(`${file}.tripo-jobs.json`, JSON.stringify(jobs));
            return result.result;
        });
    if (input.operation === "export_glb") {
        if (
            typeof p.data64 !== "string" ||
            p.data64.length > 90 * 1024 * 1024 ||
            !/^[A-Za-z0-9+/]*={0,2}$/.test(p.data64)
        )
            throw new Error("Invalid GLB export.");
        const bytes = Buffer.from(p.data64, "base64");
        if (
            bytes.length < 20 ||
            bytes.length > 64 * 1024 * 1024 ||
            bytes.readUInt32LE(0) !== 0x46546c67 ||
            bytes.readUInt32LE(4) !== 2 ||
            bytes.readUInt32LE(8) !== bytes.length
        )
            throw new Error("Invalid GLB export.");
        const target = path.join(path.dirname(file), `${path.basename(file, ".kronos3d.json")}-${randomUUID()}.glb`);
        await fs.writeFile(target, bytes, { flag: "wx", mode: 0o600 });
        return { path: target };
    }
    if (input.operation === "blend_import") {
        const modelPath = typeof p.modelPath === "string" ? path.resolve(p.modelPath) : "";
        if (path.dirname(modelPath) !== path.dirname(file) || !/\.glb$/i.test(modelPath))
            throw new Error("Import a GLB saved beside this scene project.");
        const stat = await fs.lstat(modelPath);
        if (!stat.isFile() || stat.size > 64 * 1024 * 1024)
            throw new Error("Blend import file is unavailable or too large.");
        return requestBlenderWorkspace(sender, {
            operation: "run_python",
            payload: {
                code: `import bpy\nbpy.ops.import_scene.gltf(filepath=${JSON.stringify(modelPath)})\nresult = {"imported": ${JSON.stringify(modelPath)}}`,
            },
        });
    }
}

export function registerScene3dIpc(isTrusted: (sender: WebContents) => boolean) {
    ipcMain.handle("tripo-settings", (event, input) => {
        if (event.senderFrame !== event.sender.mainFrame || !isTrusted(event.sender))
            throw new Error("Tripo Settings requires a trusted workspace surface.");
        return updateTripoCredential(input);
    });
    ipcMain.handle("scene3d-workspace", (event, input: Scene3dRequest) => {
        if (event.senderFrame !== event.sender.mainFrame || !isTrusted(event.sender))
            throw new Error("Scene editing requires a trusted workspace surface.");
        return requestScene3d(event.sender, input);
    });
}
