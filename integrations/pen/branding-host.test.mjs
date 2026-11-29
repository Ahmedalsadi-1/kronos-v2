import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

test("brands dynamic canvas document titles while preserving user document names", async () => {
    const dom = new JSDOM('<title>pen.dev - Editor</title>', { runScripts: "outside-only" });
    dom.window.eval(await readFile(new URL("./branding-host.js", import.meta.url), "utf8"));
    const dispose = dom.window.applyKronosCanvasTitle(dom.window.document);
    assert.equal(dom.window.document.title, "KronOS Canvas");
    dom.window.document.title = "hermes-agent.pen - pen.dev";
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(dom.window.document.title, "hermes-agent.pen - KronOS Canvas");
    dispose();
    dom.window.document.title = "Unmodified document";
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(dom.window.document.title, "Unmodified document");
    dom.window.close();
});
