import assert from "node:assert/strict";
import { test } from "node:test";
import { WorkspaceBridge } from "./workspace-bridge.mjs";

const Snapshot = {
  tabid: "tab-1",
  presentation: "canvas",
  viewport: { x: 0, y: 0, width: 1000, height: 800 },
  blocks: [
    {
      blockid: "block-1",
      title: "Web",
      view: "web",
      visible: true,
      meta: { secret: "must-not-leak" },
      bounds: { x: 0, y: 0, width: 600, height: 400 },
    },
  ],
};
const makeBridge = () => {
  const calls = [];
  const bridge = new WorkspaceBridge({
    binary: "/app/wsh",
    env: { WAVETERM_JWT: "scoped", WAVETERM_TABID: "tab-1" },
    execute: async (_binary, args) => {
      calls.push(args);
      return {
        stdout: args.includes("snapshot")
          ? JSON.stringify(Snapshot)
          : args.includes("screenshot")
            ? "data:image/png;base64,eA=="
            : '{"success":true}',
      };
    },
  });
  return { bridge, calls };
};

test("shares only window identity and geometry, never block metadata or workspace credentials", async () => {
  const { bridge } = makeBridge();
  const snapshot = await bridge.snapshot();
  assert.equal(snapshot.blocks[0].id, "block-1");
  assert.doesNotMatch(JSON.stringify(snapshot), /secret|must-not-leak|scoped|JWT/);
});

test("refuses arbitrary commands, foreign windows, and invalid coordinates", async () => {
  const { bridge, calls } = makeBridge();
  await assert.rejects(bridge.control({ action: "exec", text: "whoami" }), /Unsupported/);
  await assert.rejects(bridge.input({ action: "type", blockId: "other", text: "hi" }), /no longer/);
  await assert.rejects(bridge.input({ action: "click", blockId: "block-1", x: Infinity, y: 0 }), /coordinates/);
  assert.ok(calls.every((args) => args.includes("snapshot")));
});

test("passes user text as a literal argument and refreshes the real frame after input", async () => {
  const { bridge, calls } = makeBridge();
  const text = "--output=/tmp/file; $(touch /tmp/nope)";
  await bridge.input({ blockId: "block-1", action: "type", text });
  assert.deepEqual(
    calls.find((args) => args.includes("type")),
    ["-b", "block:block-1", "widget", "type", "--", text]
  );
  assert.ok(
    calls.slice(calls.findIndex((args) => args.includes("type")) + 1).some((args) => args.includes("screenshot"))
  );
});

test("requires a workspace-scoped launch", async () => {
  const bridge = new WorkspaceBridge({
    env: {},
    execute: () => {
      throw new Error("Should not execute");
    },
  });
  assert.equal(bridge.available, false);
  await assert.rejects(bridge.snapshot(), /inside the KronOS workspace terminal/);
});

test("browser navigation is scoped and accepts only web URLs", async () => {
  const { bridge, calls } = makeBridge();
  await assert.rejects(bridge.input({ blockId: "block-1", action: "navigate", url: "javascript:alert(1)" }), /HTTP/);
  await assert.rejects(
    bridge.input({ blockId: "block-1", action: "navigate", url: "https://user:secret@example.com" }),
    /credentials/
  );
  await assert.rejects(bridge.input({ blockId: "other", action: "back" }), /no longer/);
  await bridge.input({ blockId: "block-1", action: "navigate", url: "https://example.com/path?q=hello" });
  assert.ok(
    calls.some(
      (args) =>
        JSON.stringify(args) ===
        JSON.stringify([
          "-b",
          "block:block-1",
          "web",
          "eval",
          'setTimeout(() => location.assign("https://example.com/path?q=hello"), 50); true',
        ])
    )
  );
  for (const [action, expression] of [
    ["back", "history.back()"],
    ["forward", "history.forward()"],
    ["reload", "location.reload()"],
  ]) {
    await bridge.input({ blockId: "block-1", action });
    assert.ok(
      calls.some((args) => JSON.stringify(args) === JSON.stringify(["-b", "block:block-1", "web", "eval", expression]))
    );
  }
});
