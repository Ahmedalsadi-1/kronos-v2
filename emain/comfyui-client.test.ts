// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComfyUiClient, comfyOrigin, validateComfyWorkflow } from "./comfyui-client";

const Origin = "http://127.0.0.1:8188";
const Workflow = { "1": { class_type: "SaveImage", inputs: {} } };
const Directories: string[] = [];
function journal() {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "kron-comfy-test-"));
    Directories.push(directory);
    return path.join(directory, "jobs.json");
}
function json(value: unknown) {
    return new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json" } });
}
afterEach(() => {
    for (const directory of Directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true });
});

describe("ComfyUI local bridge", () => {
    it("withdraws unverified temp references without losing saved outputs when engine history disappears", async () => {
        let available = true;
        const fetcher = vi.fn(async (url) => {
            if (String(url).endsWith("/prompt")) return json({ prompt_id: "expired" });
            if (String(url).endsWith("/queue")) return json({ queue_running: [], queue_pending: [] });
            return json(
                available
                    ? {
                          expired: {
                              status: { completed: true },
                              outputs: {
                                  "1": {
                                      images: [
                                          { filename: "temporary.png", subfolder: "", type: "temp" },
                                          { filename: "saved.png", subfolder: "", type: "output" },
                                      ],
                                  },
                              },
                          },
                      }
                    : {}
            );
        });
        const client = new ComfyUiClient(journal(), fetcher as typeof fetch);
        await client.execute({ action: "submit", origin: Origin, workflow: Workflow }, "workspace-a");
        expect(
            (await client.execute({ action: "refresh", origin: Origin, id: "expired" }, "workspace-a")).jobs[0].images
        ).toHaveLength(2);
        available = false;
        const result = await client.execute({ action: "refresh", origin: Origin, id: "expired" }, "workspace-a");
        expect(result.jobs[0]).toMatchObject({
            status: "unknown",
            images: [{ filename: "saved.png", type: "output" }],
            error: expect.stringContaining("unverified"),
        });
        available = true;
        const restored = await client.execute({ action: "refresh", origin: Origin, id: "expired" }, "workspace-a");
        expect(restored.jobs[0].status).toBe("completed");
        expect(restored.jobs[0].images).toHaveLength(2);
        expect(restored.jobs[0].error).toBeUndefined();
    });
    it("uploads PNG compositions to the local engine without trusting a file path or overwriting assets", async () => {
        const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
            expect(init.redirect).toBe("error");
            expect(init.body).toBeInstanceOf(FormData);
            const body = init.body as FormData;
            expect(body.get("overwrite")).toBe("false");
            expect(body.get("type")).toBe("input");
            expect((body.get("image") as File).name).toMatch(/^kronos-composition-.*\.png$/);
            return json({ name: "reference.png", subfolder: "", type: "input" });
        });
        const client = new ComfyUiClient(journal(), fetcher as typeof fetch);
        const dataUrl = "data:image/png;base64,iVBORw0KGgo=";
        await expect(client.execute({ action: "upload", origin: Origin, dataUrl }, "workspace-a"))
            .resolves.toEqual({ inputImage: { filename: "reference.png", subfolder: "", type: "input" } });
        expect(fetcher).toHaveBeenCalledOnce();
        await expect(client.execute({ action: "upload", origin: Origin, dataUrl })).rejects.toThrow("owning workspace");
        await expect(client.execute({ action: "upload", origin: "http://example.com", dataUrl }, "workspace-a")).rejects.toThrow("local KronRender");
        await expect(client.execute({ action: "upload", origin: Origin, dataUrl: "data:image/png;base64,YmFk" }, "workspace-a")).rejects.toThrow("Invalid PNG");
        expect(fetcher).toHaveBeenCalledOnce();
    });

    it("rejects upload failures and invalid engine references instead of returning a usable asset", async () => {
        const dataUrl = "data:image/png;base64,iVBORw0KGgo=";
        for (const response of [new Response("error", { status: 500 }), json({ name: "../foreign.png", subfolder: "", type: "input" })]) {
            const client = new ComfyUiClient(journal(), vi.fn(async () => response) as typeof fetch);
            await expect(client.execute({ action: "upload", origin: Origin, dataUrl }, "workspace-a")).rejects.toThrow();
        }
    });
    it("rejects remote destinations, URL credentials and UI-format workflows", () => {
        for (const url of [
            "https://127.0.0.1:8188",
            "http://example.com",
            "http://user@localhost",
            "http://localhost/private",
            "http://localhost?secret=x",
        ])
            expect(() => comfyOrigin(url)).toThrow();
        expect(comfyOrigin(Origin)).toBe(Origin);
        expect(() => validateComfyWorkflow({ nodes: [] })).toThrow();
        expect(validateComfyWorkflow(Workflow)).toEqual(Workflow);
    });
    it("persists submitted workflows and reloads their history", async () => {
        const file = journal();
        const fetcher = vi.fn(async () => json({ prompt_id: "owned" }));
        const client = new ComfyUiClient(file, fetcher as typeof fetch);
        const result = await client.execute({ action: "submit", origin: Origin, workflow: Workflow });
        expect(result.jobs[0]).toMatchObject({ id: "owned", status: "queued", workflow: Workflow });
        expect(fs.statSync(file).mode & 0o777).toBe(0o600);
        const restored = new ComfyUiClient(
            file,
            vi.fn(async (url) =>
                String(url).endsWith("/system_stats")
                    ? json({ system: { comfyui_version: "test" } })
                    : json({ SaveImage: {} })
            ) as typeof fetch
        );
        expect((await restored.execute({ action: "health", origin: Origin })).jobs[0].id).toBe("owned");
    });
    it("maps running queues and completed image output without inventing progress", async () => {
        const fetcher = vi.fn(async (url) => {
            if (String(url).endsWith("/prompt")) return json({ prompt_id: "owned" });
            if (String(url).endsWith("/queue")) return json({ queue_running: [], queue_pending: [] });
            if (String(url).includes("/view?"))
                return new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });
            return json({
                owned: {
                    status: { completed: true, status_str: "success" },
                    outputs: { "1": { images: [{ filename: "render.png", subfolder: "", type: "output" }] } },
                },
            });
        });
        const client = new ComfyUiClient(journal(), fetcher as typeof fetch);
        await client.execute({ action: "submit", origin: Origin, workflow: Workflow }, "workspace-a");
        const job = (await client.execute({ action: "refresh", origin: Origin, id: "owned" }, "workspace-a")).jobs[0];
        expect(job).toMatchObject({
            status: "completed",
            images: [{ filename: "render.png" }],
        });
        await expect(
            client.execute({ action: "image", origin: Origin, id: job.id, image: job.images[0] }, "workspace-a")
        ).resolves.toEqual({ imageData: "data:image/png;base64,iVBORw==" });
    });
    it("rejects other users' job cancellation and image access", async () => {
        const fetcher = vi.fn();
        const client = new ComfyUiClient(journal(), fetcher);
        await expect(client.execute({ action: "cancel", origin: Origin, id: "someone-else" })).rejects.toThrow(
            "not submitted"
        );
        await expect(
            client.execute({
                action: "image",
                origin: Origin,
                id: "someone-else",
                image: { filename: "secret.png", type: "output", subfolder: "" },
            })
        ).rejects.toThrow("not submitted");
        expect(fetcher).not.toHaveBeenCalled();
    });
    it("cancels only the owned ID through the atomic endpoint", async () => {
        const fetcher = vi.fn(async (url) =>
            String(url).endsWith("/prompt") ? json({ prompt_id: "owned" }) : json({ cancelled: true })
        );
        const client = new ComfyUiClient(journal(), fetcher as typeof fetch);
        await client.execute({ action: "submit", origin: Origin, workflow: Workflow });
        expect((await client.execute({ action: "cancel", origin: Origin, id: "owned" })).jobs[0].status).toBe(
            "cancel-requested"
        );
        expect(fetcher.mock.calls[1][0]).toBe(`${Origin}/api/jobs/owned/cancel`);
        expect(fetcher.mock.calls.some(([url]) => String(url).endsWith("/interrupt"))).toBe(false);
    });
    it("keeps agent render ownership in the shared journal across restarts", async () => {
        const file = journal();
        const fetcher = vi.fn(async (url) => {
            if (String(url).endsWith("/prompt")) return json({ prompt_id: "workspace-render" });
            if (String(url).endsWith("/queue")) return json({ queue_pending: [[0, "workspace-render"]] });
            if (String(url).endsWith("/system_stats")) return json({ system: { comfyui_version: "test" } });
            return json({ SaveImage: {} });
        });
        const client = new ComfyUiClient(file, fetcher as typeof fetch);
        await client.execute({ action: "submit", origin: Origin, workflow: Workflow }, "workspace-a");
        const restored = new ComfyUiClient(file, fetcher as typeof fetch);
        const refresh = { action: "refresh", origin: Origin, id: "workspace-render" } as const;
        await expect(restored.execute(refresh, "workspace-b")).rejects.toThrow("not submitted");
        await expect(restored.execute({ ...refresh, action: "cancel" }, "workspace-b")).rejects.toThrow("not submitted");
        expect(fetcher).toHaveBeenCalledTimes(1);
        expect((await restored.execute(refresh, "workspace-a")).jobs[0]).toMatchObject({ status: "queued" });
        expect((await restored.execute({ action: "health", origin: Origin })).jobs[0].id).toBe("workspace-render");
    });
    it("surfaces rejected prompts and service failures", async () => {
        const client = new ComfyUiClient(
            journal(),
            vi.fn(async () => new Response("missing model", { status: 400 })) as typeof fetch
        );
        await expect(client.execute({ action: "submit", origin: Origin, workflow: Workflow })).rejects.toThrow(
            "missing model"
        );
    });
});

it("rejects malformed requests before touching the local service", async () => {
    const fetcher = vi.fn();
    const client = new ComfyUiClient(journal(), fetcher);
    await expect(client.execute({ action: "arbitrary", origin: Origin } as never)).rejects.toThrow("Unknown");
    await expect(client.execute({ action: "image", origin: Origin } as never)).rejects.toThrow("identity");
    expect(fetcher).not.toHaveBeenCalled();
});

it("rejects malformed stored jobs without overwriting the journal", () => {
    const file = journal();
    fs.writeFileSync(file, JSON.stringify([{ id: "broken" }]));
    expect(() => new ComfyUiClient(file)).toThrow("journal");
    expect(JSON.parse(fs.readFileSync(file, "utf8"))).toEqual([{ id: "broken" }]);
});
