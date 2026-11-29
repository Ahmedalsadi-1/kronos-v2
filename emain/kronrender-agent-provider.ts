// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { spawn } from "node:child_process";
import { readFile, realpath, stat } from "node:fs/promises";
import { dirname, join, sep } from "node:path";
import { resolveHermesBinary } from "./hermes-runtime";
import { managedAgentEnvironment } from "./managed-agent-environment";

const EditScript = `
import importlib, json, sys
from hermes_cli.env_loader import load_hermes_dotenv
load_hermes_dotenv()
request = json.load(sys.stdin)
module = importlib.import_module("plugins.image_gen.openai-codex")
provider = module.OpenAICodexImageGenProvider()
if not provider.is_available():
    print(json.dumps({"success": False, "error": "Connect the existing KronOS ChatGPT/Codex account to edit images."}))
else:
    result = provider.generate(request["prompt"], aspect_ratio=request["aspectRatio"], image_url=request["dataUrl"])
    print(json.dumps({k: result.get(k) for k in ("success", "error", "error_type", "image", "provider", "model", "reported_quality", "reported_size")}))
`;

export async function editWithAgentProvider(
    input: { prompt: string; aspectRatio: string; dataUrl: string },
    signal: AbortSignal
) {
    signal.throwIfAborted();
    const binary = await resolveHermesBinary();
    const environment: NodeJS.ProcessEnv = { ...managedAgentEnvironment(), HERMES_DISABLE_LAZY_INSTALLS: "1" };
    const python = join(dirname(binary), process.platform === "win32" ? "python.exe" : "python");
    const response = await new Promise<Record<string, any>>((resolve, reject) => {
        const child = spawn(python, ["-c", EditScript], {
            env: environment,
            signal,
            windowsHide: true,
            stdio: ["pipe", "pipe", "pipe"],
        });
        let stdout = "";
        let settled = false;
        const finish = (error?: Error, result?: Record<string, any>) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            error ? reject(error) : resolve(result);
        };
        const timer = setTimeout(() => {
            child.kill();
            finish(new Error("The image provider timed out. No fallback renderer was used."));
        }, 300000);
        child.stdout.on("data", (data) => {
            stdout += data.toString();
            if (stdout.length > 64000) {
                child.kill();
                finish(new Error("The image provider returned an invalid response."));
            }
        });
        child.stderr.resume();
        child.on("error", () =>
            finish(new Error(signal.aborted ? "Image edit cancelled." : "Could not start the KronOS image provider."))
        );
        child.on("close", (code) => {
            if (code !== 0)
                return finish(new Error("The KronOS image provider failed. No fallback renderer was used."));
            try {
                finish(undefined, JSON.parse(stdout.trim().split(/\r?\n/).at(-1)));
            } catch {
                finish(new Error("The KronOS image provider returned no valid result."));
            }
        });
        child.stdin.on("error", () => {});
        child.stdin.end(JSON.stringify(input));
    });
    signal.throwIfAborted();
    if (response.success !== true) throw new Error(String(response.error || "The image edit failed.").slice(0, 1000));
    const cache = await realpath(join(environment.HERMES_HOME, "cache", "generated", "images"));
    const imagePath = await realpath(response.image);
    if (!imagePath.startsWith(cache + sep) || (await stat(imagePath)).size > 20_000_000)
        throw new Error("The provider returned an invalid image asset.");
    const image = await readFile(imagePath);
    if (image.length < 8 || !image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
        throw new Error("The provider returned an unsupported image asset.");
    return {
        dataUrl: `data:image/png;base64,${image.toString("base64")}`,
        provider: response.provider,
        model: response.model,
        reportedQuality: response.reported_quality,
        reportedSize: response.reported_size,
    };
}
