import { describe, expect, it, vi } from "vitest";
import { TripoClient, tripoAssetUrl } from "./tripo-client";

function json(data: unknown) {
    return new Response(JSON.stringify({ code: 0, data }), { status: 200 });
}

function glb() {
    const bytes = new Uint8Array(24);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, 0x46546c67, true);
    view.setUint32(4, 2, true);
    view.setUint32(8, bytes.length, true);
    view.setUint32(12, 4, true);
    view.setUint32(16, 0x4e4f534a, true);
    bytes.set(new TextEncoder().encode("{}  "), 20);
    return bytes;
}

describe("Tripo client", () => {
    it("uses the v3 text/image contracts with explicit texture and PBR settings", async () => {
        const fetcher = vi.fn().mockResolvedValue(json({ task_id: "task-1" }));
        const client = new TripoClient("test-key", fetcher);
        expect(await client.generate({ prompt: "A ceramic fox", texture: false, faceLimit: 5000 })).toEqual({
            taskId: "task-1",
            status: "queued",
            progress: 0,
        });
        const [url, init] = fetcher.mock.calls[0];
        expect(url).toBe("https://openapi.tripo3d.ai/v3/generation/text-to-model");
        expect(JSON.parse(init.body)).toEqual({
            prompt: "A ceramic fox",
            model: "v3.1-20260211",
            texture: false,
            pbr: false,
            face_limit: 5000,
        });
        fetcher.mockResolvedValue(json({ task_id: "task-2" }));
        await client.generate({ imageUrl: "https://example.com/fox.png" });
        expect(fetcher.mock.calls[1][0].endsWith("/generation/image-to-model")).toBe(true);
        expect(JSON.parse(fetcher.mock.calls[1][1].body)).toHaveProperty("input", "https://example.com/fox.png");
    });

    it("does not retry ambiguous submissions or return upstream error bodies", async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response("secret provider details", { status: 429 }));
        await expect(new TripoClient("test-key", fetcher).generate({ prompt: "fox" })).rejects.toThrow("(429)");
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it("rejects invalid combinations before a network call and reports missing setup", async () => {
        const fetcher = vi.fn();
        const client = new TripoClient("", fetcher);
        await expect(client.generate({ prompt: "fox", imageUrl: "https://example.com/x.png" })).rejects.toThrow(
            "exactly one"
        );
        await expect(client.generate({ prompt: "fox", model: "other" })).rejects.toThrow("supported Tripo");
        await expect(client.generate({ prompt: "fox" })).rejects.toThrow("TRIPO_API_KEY");
        expect(fetcher).not.toHaveBeenCalled();
    });

    it("binds task results to the requested ID and validates remote assets", async () => {
        const fetcher = vi.fn().mockResolvedValue(
            json({
                task_id: "t1",
                status: "success",
                progress: 100,
                output: { model_url: "https://cdn.tripo3d.ai/model.glb" },
            })
        );
        const client = new TripoClient("test-key", fetcher);
        expect(await client.task("t1")).toMatchObject({
            taskId: "t1",
            status: "success",
            modelUrl: "https://cdn.tripo3d.ai/model.glb",
        });
        fetcher.mockResolvedValue(json({ task_id: "different", status: "success" }));
        await expect(client.task("t1")).rejects.toThrow("different task");
        await expect(client.task("../private")).rejects.toThrow("task ID");
    });

    it("downloads only bounded provider GLBs without forwarding credentials", async () => {
        const fetcher = vi.fn().mockResolvedValue(new Response(glb()));
        const client = new TripoClient("test-key", fetcher);
        expect(await client.downloadModel("https://cdn.tripo3d.ai/model.glb?signature=x")).toEqual(glb());
        expect(fetcher.mock.calls[0][1]).toMatchObject({ redirect: "error" });
        expect(fetcher.mock.calls[0][1].headers).toBeUndefined();
        fetcher.mockResolvedValue(new Response("not a model"));
        await expect(client.downloadModel("https://cdn.tripo3d.ai/model.glb")).rejects.toThrow("glTF");
        fetcher.mockResolvedValue(new Response(glb(), { headers: { "content-length": String(65 * 1024 * 1024) } }));
        await expect(client.downloadModel("https://cdn.tripo3d.ai/model.glb")).rejects.toThrow("size");
        for (const value of [
            "http://cdn.tripo3d.ai/x",
            "https://127.0.0.1/x",
            "https://tripo3d.ai.evil.test/x",
            "https://user:pass@cdn.tripo3d.ai/x",
        ]) {
            expect(() => tripoAssetUrl(value)).toThrow();
        }
    });
});
