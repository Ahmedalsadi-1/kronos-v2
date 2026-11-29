// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseModule, readPiece, resolveAuth } from "./catalog-source.mjs";

const Revision = "b541150a7d071d22a8d1ba9116b64ad638e38239";
const Root = fileURLToPath(new URL("../../", import.meta.url));
const Cache = path.join(tmpdir(), "kronos-activepieces-catalog", Revision);
const Prefix = "packages/pieces/community/";

async function fetchText(url, allowMissing = false) {
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
            if (allowMissing && response.status === 404) return null;
            if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
            return await response.text();
        } catch (error) {
            if (attempt === 2) throw error;
        }
    }
}

async function cachedText(filename, url, allowMissing = false) {
    const cached = path.join(Cache, filename);
    try {
        return await readFile(cached, "utf8");
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
    }
    const text = await fetchText(url, allowMissing);
    if (text == null) return null;
    await mkdir(path.dirname(cached), { recursive: true });
    await writeFile(cached, text);
    return text;
}

async function source(filename) {
    return cachedText(
        filename,
        `https://raw.githubusercontent.com/activepieces/activepieces/${Revision}/${filename}`,
        true
    );
}

const tree = JSON.parse(
    await cachedText(
        "tree.json",
        `https://api.github.com/repos/activepieces/activepieces/git/trees/${Revision}?recursive=1`
    )
);
if (tree.truncated) throw new Error("Incomplete source tree");
const files = new Set(tree.tree.map((entry) => entry.path));
const entries = [...files].filter((filename) => /^packages\/pieces\/community\/[^/]+\/src\/index\.ts$/.test(filename));
const modules = new Map();
async function loadModule(from, relative) {
    const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), relative));
    if (!base.startsWith(Prefix)) return null;
    const filename = [base + ".ts", base + "/index.ts"].find((candidate) => files.has(candidate));
    if (!filename) return null;
    if (!modules.has(filename))
        modules.set(
            filename,
            source(filename).then((text) => ({ module: parseModule(text, filename), filename }))
        );
    return modules.get(filename);
}
const connectors = [];
const failures = [];
let next = 0;
await Promise.all(
    Array.from({ length: 12 }, async () => {
        while (next < entries.length) {
            const filename = entries[next++];
            const id = filename.slice(Prefix.length).split("/")[0];
            try {
                const module = parseModule(await source(filename), filename);
                const { authNode, ...piece } = readPiece(module, id);
                const auth = await resolveAuth(authNode, module, filename, loadModule);
                connectors.push({ ...piece, auth });
            } catch (error) {
                failures.push(`${id}: ${error.message}`);
            }
            if ((connectors.length + failures.length) % 100 === 0)
                process.stdout.write(`${connectors.length} connectors read\n`);
        }
    })
);
if (failures.length) throw new Error(failures.join("\n"));
connectors.sort((a, b) => a.name.localeCompare(b.name, "en") || a.id.localeCompare(b.id, "en"));
const license = await source("LICENSE");
if (!license) throw new Error("Missing upstream license");
const output = { source: "https://github.com/activepieces/activepieces", revision: Revision, connectors };
await writeFile(
    path.join(Root, "frontend/hermes/app/settings/connection-catalog.json"),
    JSON.stringify(output, null, 4) + "\n"
);
await writeFile(path.join(Root, "integrations/activepieces/LICENSE"), license);
process.stdout.write(
    `Saved ${connectors.length} connectors; ${connectors.filter((piece) => piece.auth.includes("unknown")).length} with unresolved authentication.\n`
);
