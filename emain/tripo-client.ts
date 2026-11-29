// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

const TripoOrigin = "https://openapi.tripo3d.ai/v3";
const MaxModelBytes = 64 * 1024 * 1024;
const Models = new Set(["v3.1-20260211", "v3.0-20250812", "P1-20260311", "P2-20260801"]);

export type TripoGenerationInput = {
    prompt?: string;
    imageUrl?: string;
    model?: string;
    texture?: boolean;
    faceLimit?: number;
};

export type TripoTask = {
    taskId: string;
    status: string;
    progress: number;
    modelUrl?: string;
    previewUrl?: string;
};

function taskId(value: unknown): string {
    if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(value)) {
        throw new Error("Invalid Tripo task ID.");
    }
    return value;
}

export function tripoAssetUrl(value: string): URL {
    const url = new URL(value);
    if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        (url.port && url.port !== "443") ||
        !["tripo3d.ai", "tripo3d.com"].some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))
    ) {
        throw new Error("Tripo returned an unsupported asset host.");
    }
    return url;
}

async function readBounded(response: Response, limit: number): Promise<Uint8Array> {
    if (!response.ok || !response.body) throw new Error("Could not download the Tripo response.");
    if (Number(response.headers.get("content-length")) > limit) {
        await response.body.cancel();
        throw new Error("Tripo output exceeds the supported size.");
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            length += value.byteLength;
            if (length > limit) {
                await reader.cancel();
                throw new Error("Tripo output exceeds the supported size.");
            }
            chunks.push(value);
        }
    } finally {
        reader.releaseLock();
    }
    const result = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.byteLength;
    }
    return result;
}

export function validateTripoGlb(bytes: Uint8Array): void {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (
        bytes.byteLength < 20 ||
        view.getUint32(0, true) !== 0x46546c67 ||
        view.getUint32(4, true) !== 2 ||
        view.getUint32(8, true) !== bytes.byteLength ||
        view.getUint32(16, true) !== 0x4e4f534a ||
        view.getUint32(12, true) > bytes.byteLength - 20
    ) {
        throw new Error("Tripo did not return a complete glTF 2.0 binary model.");
    }
}

export class TripoClient {
    constructor(
        private apiKey: string,
        private fetcher: typeof fetch = fetch
    ) {}

    private async request(route: string, body?: unknown, signal?: AbortSignal): Promise<any> {
        if (!this.apiKey?.trim()) throw new Error("Set TRIPO_API_KEY in the desktop host environment to use Tripo.");
        const response = await this.fetcher(`${TripoOrigin}${route}`, {
            method: body == null ? "GET" : "POST",
            headers: {
                Authorization: `Bearer ${this.apiKey}`,
                ...(body == null ? {} : { "Content-Type": "application/json" }),
            },
            ...(body == null ? {} : { body: JSON.stringify(body) }),
            redirect: "error",
            signal: AbortSignal.any([AbortSignal.timeout(30000), ...(signal ? [signal] : [])]),
        });
        if (!response.ok) throw new Error(`Tripo API request failed (${response.status}).`);
        const bytes = await readBounded(response, 1024 * 1024);
        let result: any;
        try {
            result = JSON.parse(new TextDecoder().decode(bytes));
        } catch {
            throw new Error("Tripo returned an invalid response.");
        }
        if (result.code !== 0 || !result.data || typeof result.data !== "object") {
            throw new Error("Tripo API rejected the request. Check the input and account credits.");
        }
        return result.data;
    }

    async generate(input: TripoGenerationInput, signal?: AbortSignal): Promise<TripoTask> {
        const prompt = input.prompt?.trim();
        const imageUrl = input.imageUrl?.trim();
        if (Boolean(prompt) === Boolean(imageUrl))
            throw new Error("Provide exactly one prompt or reference image URL.");
        if (prompt && prompt.length > 1024) throw new Error("Tripo prompts support at most 1024 characters.");
        if (imageUrl) {
            const url = new URL(imageUrl);
            if (url.protocol !== "https:" || url.username || url.password || imageUrl.length > 8192) {
                throw new Error("Use a public HTTPS reference image URL without credentials.");
            }
        }
        const model = input.model ?? "v3.1-20260211";
        if (!Models.has(model)) throw new Error("Choose a supported Tripo model version.");
        if (
            input.faceLimit != null &&
            (!Number.isSafeInteger(input.faceLimit) ||
                input.faceLimit < 500 ||
                input.faceLimit > (model === "P1-20260311" ? 20000 : 50000))
        ) {
            throw new Error("Choose a preview mesh budget from 500 to 50000 faces (P1 supports up to 20000).");
        }
        const texture = input.texture !== false;
        const data = await this.request(
            `/generation/${imageUrl ? "image" : "text"}-to-model`,
            {
                ...(imageUrl ? { input: imageUrl } : { prompt }),
                model,
                texture,
                pbr: texture,
                ...(input.faceLimit != null ? { face_limit: input.faceLimit } : {}),
            },
            signal
        );
        return { taskId: taskId(data.task_id), status: "queued", progress: 0 };
    }

    async task(id: string, signal?: AbortSignal): Promise<TripoTask> {
        const data = await this.request(`/tasks/${taskId(id)}`, undefined, signal);
        if (data.task_id !== id) throw new Error("Tripo returned a different task ID.");
        const statuses = ["queued", "running", "success", "failed", "cancelled", "banned", "expired", "pending"];
        if (!statuses.includes(data.status)) throw new Error("Tripo returned an unknown task state.");
        const modelUrl = data.output?.model_url;
        const previewUrl = data.output?.rendered_image_url;
        if (modelUrl) tripoAssetUrl(modelUrl);
        if (previewUrl) tripoAssetUrl(previewUrl);
        return {
            taskId: id,
            status: data.status,
            progress: Number.isFinite(data.progress) ? Math.min(100, Math.max(0, data.progress)) : 0,
            ...(modelUrl ? { modelUrl } : {}),
            ...(previewUrl ? { previewUrl } : {}),
        };
    }

    async downloadModel(value: string, signal?: AbortSignal): Promise<Uint8Array> {
        const url = tripoAssetUrl(value);
        // Signed CDN downloads must not receive the API bearer or follow a redirect to another origin.
        const response = await this.fetcher(url.href, {
            redirect: "error",
            signal: AbortSignal.any([AbortSignal.timeout(120000), ...(signal ? [signal] : [])]),
        });
        const bytes = await readBounded(response, MaxModelBytes);
        validateTripoGlb(bytes);
        return bytes;
    }
}
