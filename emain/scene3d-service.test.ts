import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeScene3dDemo } from "../frontend/util/scene3d";
import { readScene3d, registerScene3dIpc, requestScene3d, scene3dPath, writeScene3d } from "./scene3d-service";

const mocks = vi.hoisted(() => ({
    handlers: new Map<string, any>(),
    generate: vi.fn(),
    task: vi.fn(),
    download: vi.fn(),
    blend: vi.fn(),
}));
vi.mock("electron", () => ({ ipcMain: { handle: (name, handler) => mocks.handlers.set(name, handler) } }));
vi.mock("./tripo-credentials", () => ({ readTripoKey: async () => process.env.TRIPO_API_KEY || "", tripoCredentialStatus: async () => ({ configured: !!process.env.TRIPO_API_KEY }), updateTripoCredential: vi.fn() }));
vi.mock("./blender-workspace", () => ({ requestBlenderWorkspace: mocks.blend }));
vi.mock("./tripo-client", async (importOriginal) => ({
    ...(await importOriginal<typeof import("./tripo-client")>()),
    TripoClient: class {
        generate = mocks.generate;
        task = mocks.task;
        downloadModel = mocks.download;
    },
}));

function modelBytes() {
    const bytes = new Uint8Array(24);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, 0x46546c67, true);
    view.setUint32(4, 2, true);
    view.setUint32(8, 24, true);
    view.setUint32(12, 4, true);
    view.setUint32(16, 0x4e4f534a, true);
    bytes.set(new TextEncoder().encode("{}  "), 20);
    return bytes;
}

let directory: string;
let file: string;
const owner = { id: 440, mainFrame: {} } as any;

beforeEach(async () => {
    vi.clearAllMocks();
    vi.stubEnv("TRIPO_API_KEY", "test-key");
    directory = await mkdtemp(path.join(os.tmpdir(), "kronos-scene3d-test-"));
    file = path.join(directory, "model.kronos3d.json");
    await writeScene3d(file, makeScene3dDemo());
    mocks.generate.mockResolvedValue({ taskId: "task-one", status: "queued", progress: 0 });
    mocks.task.mockResolvedValue({
        taskId: "task-one",
        status: "success",
        progress: 100,
        modelUrl: "https://cdn.tripo3d.ai/model.glb",
    });
    mocks.download.mockResolvedValue(modelBytes());
    mocks.blend.mockResolvedValue({ imported: true });
});

afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(directory, { recursive: true, force: true });
});

describe("scene file persistence", () => {
    it("rejects stale revisions without changing the latest document", async () => {
        const initial = await readScene3d(file);
        const changed = { ...initial.document, name: "Changed in inspector" };
        const next = await writeScene3d(file, changed, initial.revision);
        expect(next.revision).not.toBe(initial.revision);
        await expect(writeScene3d(file, initial.document, initial.revision)).rejects.toThrow("changed on disk");
        expect((await readScene3d(file)).document.name).toBe(changed.name);
    });

    it("rejects symlink scene files and non-project paths", async () => {
        const link = path.join(directory, "linked.kronos3d.json");
        await symlink(file, link);
        await expect(readScene3d(link)).rejects.toThrow("unavailable");
        await expect(writeScene3d(link, makeScene3dDemo())).rejects.toThrow("unavailable");
        expect(() => scene3dPath("relative.kronos3d.json")).toThrow("absolute");
        expect(() => scene3dPath(path.join(directory, "credentials.json"))).toThrow("project path");
    });
});

describe("Tripo jobs", () => {
    it("journals submission before the call and deduplicates concurrent retries", async () => {
        const payload = { path: file, requestId: "stable-request", prompt: "fox" };
        const results = await Promise.all([
            requestScene3d(owner, { operation: "tripo_generate", payload }),
            requestScene3d(owner, { operation: "tripo_generate", payload }),
        ]);
        expect(mocks.generate).toHaveBeenCalledTimes(1);
        expect(results[1]).not.toHaveProperty("modelUrl");
        expect(results[1]).not.toHaveProperty("previewUrl");
        const jobs = JSON.parse(await readFile(`${file}.tripo-jobs.json`, "utf8"));
        expect(jobs[0]).toMatchObject({ requestId: "stable-request", taskId: "task-one" });
        await expect(
            requestScene3d(owner, { operation: "tripo_generate", payload: { ...payload, prompt: "cat" } })
        ).rejects.toThrow("different generation settings");
    });

    it("retains an uncertain submission so retrying cannot spend credits twice", async () => {
        mocks.generate.mockRejectedValue(new Error("Network timeout"));
        const input = { operation: "tripo_generate", payload: { path: file, requestId: "uncertain", prompt: "fox" } };
        await expect(requestScene3d(owner, input)).rejects.toThrow("timeout");
        await expect(requestScene3d(owner, input)).rejects.toThrow("uncertain");
        expect(mocks.generate).toHaveBeenCalledTimes(1);
    });

    it("refuses unrelated tasks and reports missing credentials before a network request", async () => {
        await expect(
            requestScene3d(owner, { operation: "tripo_task", payload: { path: file, taskId: "unowned" } })
        ).rejects.toThrow("does not belong");
        expect(mocks.task).not.toHaveBeenCalled();
        vi.stubEnv("TRIPO_API_KEY", "");
        expect(await requestScene3d(owner, { operation: "tripo_status", payload: {} })).toEqual({ configured: false });
        await expect(
            requestScene3d(owner, {
                operation: "tripo_generate",
                payload: { path: file, requestId: "missing-key", prompt: "fox" },
            })
        ).rejects.toThrow("Settings");
        expect(mocks.generate).not.toHaveBeenCalled();
    });

    it("validates journal identities, statuses and deterministic output paths", async () => {
        await requestScene3d(owner, {
            operation: "tripo_generate",
            payload: { path: file, requestId: "one", prompt: "fox" },
        });
        const journal = `${file}.tripo-jobs.json`;
        const [job] = JSON.parse(await readFile(journal, "utf8"));
        for (const invalid of [
            [{ ...job, status: "invented" }],
            [{ ...job, taskId: "../foreign" }],
            [{ ...job, fingerprint: "bad" }],
            [{ ...job, modelPath: "/foreign/model.glb" }],
            [job, job],
        ]) {
            await writeFile(journal, JSON.stringify(invalid));
            await expect(requestScene3d(owner, { operation: "read", payload: { path: file } })).rejects.toThrow(
                "Invalid Tripo job history"
            );
        }
    });

    it("recovers a downloaded GLB after interrupted journal update without another request", async () => {
        await requestScene3d(owner, {
            operation: "tripo_generate",
            payload: { path: file, requestId: "one", prompt: "fox" },
        });
        const modelPath = path.join(directory, "model-task-one.glb");
        await writeFile(modelPath, modelBytes());
        expect(
            await requestScene3d(owner, { operation: "tripo_import", payload: { path: file, taskId: "task-one" } })
        ).toEqual({ path: modelPath, taskId: "task-one" });
        expect(mocks.task).not.toHaveBeenCalled();
        expect(mocks.download).not.toHaveBeenCalled();
        const read = (await requestScene3d(owner, { operation: "read", payload: { path: file } })) as any;
        expect(read.jobs[0]).toMatchObject({ status: "downloaded", modelPath });
        const node = {
            id: "generated-asset",
            name: "Fox",
            kind: "model",
            modelPath,
            position: [0, 0, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            visible: true,
            provenance: { provider: "Tripo", taskId: "task-one" },
        };
        await writeScene3d(
            file,
            {
                ...read.document,
                nodes: [
                    ...read.document.nodes,
                    { ...node, provenance: { provider: "Tripo", taskId: "different-task" } },
                ],
            },
            read.revision
        );
        const unmatched = (await requestScene3d(owner, { operation: "read", payload: { path: file } })) as any;
        expect(unmatched.jobs[0].status).toBe("downloaded");
        await writeScene3d(
            file,
            {
                ...unmatched.document,
                nodes: unmatched.document.nodes.map((existing) => (existing.id === node.id ? node : existing)),
            },
            unmatched.revision
        );
        const attached = (await requestScene3d(owner, { operation: "read", payload: { path: file } })) as any;
        expect(attached.jobs[0].status).toBe("attached");
        await writeScene3d(
            file,
            { ...attached.document, nodes: attached.document.nodes.filter((n) => n.id !== node.id) },
            attached.revision
        );
        const removed = (await requestScene3d(owner, { operation: "read", payload: { path: file } })) as any;
        expect(removed.jobs[0].status).toBe("attached");
        expect(removed.document.nodes.some((n) => n.id === node.id)).toBe(false);
    });

    it("does not overwrite corrupt or symlinked output during recovery", async () => {
        await requestScene3d(owner, {
            operation: "tripo_generate",
            payload: { path: file, requestId: "one", prompt: "fox" },
        });
        const modelPath = path.join(directory, "model-task-one.glb");
        await writeFile(modelPath, "incomplete output");
        await expect(
            requestScene3d(owner, { operation: "tripo_import", payload: { path: file, taskId: "task-one" } })
        ).rejects.toThrow("glTF");
        expect(await readFile(modelPath, "utf8")).toBe("incomplete output");
        await rm(modelPath);
        await symlink(file, modelPath);
        await expect(
            requestScene3d(owner, { operation: "tripo_import", payload: { path: file, taskId: "task-one" } })
        ).rejects.toThrow("Existing Tripo output");
        expect(mocks.download).not.toHaveBeenCalled();
    });
});

describe("native ownership", () => {
    it("denies guest frames and untrusted senders before a file operation", async () => {
        registerScene3dIpc(() => false);
        expect(() =>
            mocks.handlers.get("scene3d-workspace")(
                { sender: owner, senderFrame: owner.mainFrame },
                { operation: "read", payload: { path: file } }
            )
        ).toThrow("trusted");
        registerScene3dIpc(() => true);
        expect(() =>
            mocks.handlers.get("scene3d-workspace")(
                { sender: owner, senderFrame: {} },
                { operation: "read", payload: { path: file } }
            )
        ).toThrow("trusted");
    });

    it("imports only a sibling GLB through the same existing Blend owner", async () => {
        const modelPath = path.join(directory, "fox.glb");
        await writeFile(modelPath, "test-glb");
        await requestScene3d(owner, { operation: "blend_import", payload: { path: file, modelPath } });
        expect(mocks.blend).toHaveBeenCalledWith(owner, expect.objectContaining({ operation: "run_python" }));
        expect(mocks.blend.mock.calls[0][1].payload.code).toContain("bpy.ops.import_scene.gltf");
        expect(mocks.blend.mock.calls[0][1].payload.code).not.toMatch(/read_factory|open_mainfile/);
        await expect(
            requestScene3d(owner, {
                operation: "blend_import",
                payload: { path: file, modelPath: path.join(directory, "..", "foreign.glb") },
            })
        ).rejects.toThrow("beside");
        mocks.blend.mockRejectedValue(new Error("Start Blender from the existing project"));
        await expect(
            requestScene3d({ id: 441 } as any, { operation: "blend_import", payload: { path: file, modelPath } })
        ).rejects.toThrow("existing project");
        expect(mocks.blend.mock.calls.at(-1)[0].id).toBe(441);
    });
});

it("refuses a generated-model import when the live Blend owner changed", async () => {
    await requestScene3d(owner, { operation: "tripo_generate", payload: { path: file, requestId: "native-one", prompt: "ceramic fox" } });
    await requestScene3d(owner, { operation: "tripo_import", payload: { path: file, taskId: "task-one" } });
    mocks.blend.mockResolvedValue({sessionId:"new-session",sceneName:"Scene"});
    await expect(requestScene3d(owner, { operation:"tripo_blend_import",payload:{path:file,taskId:"task-one",sessionId:"old-session",sceneName:"Scene"} })).rejects.toThrow("project changed");
    expect(mocks.blend.mock.calls.map((args) => args[1].operation)).toEqual(["scene"]);
});
it("attaches generated models to the existing Blend scene and preserves failed import recovery", async () => {
    await requestScene3d(owner, { operation: "tripo_generate", payload: { path: file, requestId: "native-one", prompt: "ceramic fox" } });
    await requestScene3d(owner, { operation: "tripo_import", payload: { path: file, taskId: "task-one" } });
    mocks.blend.mockImplementation(async (_owner, input) => input.operation === "scene" ? {sessionId:"native-session",sceneName:"Scene"} : {ok:false});
    const payload = {path:file,taskId:"task-one",sessionId:"native-session",sceneName:"Scene"};
    await expect(requestScene3d(owner, {operation:"tripo_blend_import",payload})).rejects.toThrow("could not import");
    expect(JSON.parse(await readFile(`${file}.tripo-jobs.json`,"utf8"))[0].status).toBe("downloaded");
    mocks.blend.mockImplementation(async (_owner, input) => input.operation === "scene" ? {sessionId:"native-session",sceneName:"Scene"} : {ok:true,result:{objects:["Fox"],taskId:"task-one"}});
    expect(await requestScene3d(owner,{operation:"tripo_blend_import",payload})).toEqual({objects:["Fox"],taskId:"task-one"});
    expect(JSON.parse(await readFile(`${file}.tripo-jobs.json`,"utf8"))[0].status).toBe("attached");
    expect(mocks.blend.mock.calls.every(([sender]) => sender === owner)).toBe(true);
    expect(mocks.blend.mock.calls.every((args) => !["start","stop"].includes(args[1].operation))).toBe(true);
});
it("keeps credential writes inaccessible to guest frames and agent scene operations", async () => {
    registerScene3dIpc(() => true);
    const handler = mocks.handlers.get("tripo-settings");
    expect(() => handler({sender:owner,senderFrame:{}},{operation:"save",key:"do-not-save"})).toThrow("trusted");
    await expect(requestScene3d(owner,{operation:"tripo_settings",payload:{operation:"save",key:"do-not-save"}})).rejects.toThrow("Invalid scene");
});
