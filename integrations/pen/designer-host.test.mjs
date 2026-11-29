// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import test from "node:test";
import { patchPenCanvasMenuShortcuts } from "./patch-runtime.mjs";

function fixture() {
  const dom = new JSDOM('<div class="sidebar-tab-switcher"></div>', {
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const keyboard = [];
  const excludesMenu = new Function(
    "document",
    "return " + patchPenCanvasMenuShortcuts(`document.activeElement.closest('[role="menu"]')`)
  );
  dom.window.addEventListener(
    "keydown",
    (event) => {
      if (!excludesMenu(dom.window.document)) keyboard.push(event.key);
    },
    true
  );
  const selectedNodes = new Set();
  const scene = {
    selectionManager: {
      selectedNodes,
      getWorldspaceBounds: () => (selectedNodes.size ? { x: 0, y: 0, width: 500, height: 300 } : null),
    },
    scenegraph: {},
    eventEmitter: new EventEmitter(),
    camera: Object.assign(new EventEmitter(), { toScreen: (x, y) => ({ x, y }) }),
    containerBounds: { x: 0, y: 0 },
  };
  const calls = [];
  const commands = {
    get: () => ({
      commands: ["group", "ungroup", "align-left", "duplicate", "rectangle-tool", "zoom-to-fit"].map((id) => ({
        id,
        label: id.replaceAll("-", " "),
        enabled: true,
      })),
    }),
    run: ({ id }) => {
      calls.push(id);
      if (id === "group") {
        const children = [...selectedNodes];
        selectedNodes.clear();
        selectedNodes.add({ type: "group", properties: { resolved: {} }, children });
      } else if (id === "ungroup") {
        const children = [...selectedNodes][0].children;
        selectedNodes.clear();
        for (const child of children) selectedNodes.add(child);
      }
      scene.eventEmitter.emit("selectionChange");
    },
  };
  dom.window.eval(readFileSync(new URL("./designer-host.js", import.meta.url), "utf8"));
  const designer = dom.window.createKronosPenDesigner(scene, dom.window.document, () => {}, commands);
  const flush = () =>
    new Promise((resolve) => dom.window.requestAnimationFrame(() => dom.window.requestAnimationFrame(resolve)));
  const dispose = () => {
    designer.dispose();
    dom.window.close();
  };
  return { dom, scene, selectedNodes, calls, keyboard, flush, dispose };
}

test("drag-selected live widgets expose grouping and alignment without image-only actions", async () => {
  const f = fixture();
  try {
    for (const blockId of ["one", "two"])
      f.selectedNodes.add({
        type: "frame",
        properties: { resolved: { metadata: { type: "kronos-live-widget", blockId } } },
        children: [],
      });
    await f.flush();
    const doc = f.dom.window.document;
    const toolbar = doc.querySelector('[aria-label="Canvas selection actions"]');
    assert.equal(toolbar.hidden, false);
    assert.equal(toolbar.querySelector('[aria-label="Generate from selection"]').hidden, true);
    assert.equal(toolbar.querySelector('[data-command="duplicate"]').disabled, true);
    toolbar.querySelector('[aria-label="Group objects"]').click();
    assert.equal(f.calls.at(-1), "group");
    assert.equal(toolbar.querySelector('[aria-label="Ungroup objects"]').disabled, false);
    toolbar.querySelector('[data-command="align-left"]').click();
    assert.equal(f.calls.at(-1), "align-left");
    toolbar.querySelector('[aria-label="Ungroup objects"]').click();
    assert.equal(f.calls.at(-1), "ungroup");
    assert.equal(f.selectedNodes.size, 2);
  } finally {
    f.dispose();
  }
});

test("canvas tools stay available without a selection and support keyboard navigation", async () => {
  const f = fixture();
  try {
    await f.flush();
    const doc = f.dom.window.document;
    const menu = doc.querySelector(".sidebar-tab-switcher [data-kronos-canvas-tools]");
    assert.ok(menu);
    assert.equal(doc.querySelector('[aria-label="Canvas selection actions"]').hidden, true);
    const summary = menu.querySelector("summary");
    summary.focus();
    summary.dispatchEvent(
      new f.dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })
    );
    assert.equal(menu.open, true);
    assert.equal(doc.activeElement.dataset.command, "rectangle-tool");
    doc.activeElement.click();
    assert.equal(f.calls.at(-1), "rectangle-tool");
    assert.equal(menu.open, false);
    summary.dispatchEvent(
      new f.dom.window.KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true })
    );
    assert.equal(doc.activeElement.dataset.command, "zoom-to-fit");
    doc.activeElement.dispatchEvent(
      new f.dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })
    );
    assert.equal(menu.open, false);
    assert.deepEqual(f.keyboard, []);
  } finally {
    f.dispose();
  }
});

test("arrangement popup opens toward available viewport space", async () => {
  const f = fixture();
  try {
    f.selectedNodes.add({ type: "rectangle", children: [], properties: { resolved: {} } });
    await f.flush();
    const details = f.dom.window.document.querySelector('[aria-label="Canvas selection actions"] details');
    const summary = details.querySelector("summary");
    summary.getBoundingClientRect = () => ({ top: 40, bottom: 72 });
    details.open = true;
    details.kronosPosition();
    assert.equal(details.hasAttribute("data-open-up"), false);
    summary.getBoundingClientRect = () => ({
      top: f.dom.window.innerHeight - 80,
      bottom: f.dom.window.innerHeight - 48,
    });
    details.kronosPosition();
    assert.equal(details.hasAttribute("data-open-up"), true);
    assert.ok(
      parseFloat(details.querySelector('[role="menu"]').style.maxHeight) <= summary.getBoundingClientRect().top - 12
    );
  } finally {
    f.dispose();
  }
});

test("keyboard boundary patch is guarded and repeatable", () => {
  const source = `document.activeElement.closest('[role="menu"]')`;
  const result = patchPenCanvasMenuShortcuts(source);
  assert.match(result, /data-kronos-canvas-menu/);
  assert.equal(patchPenCanvasMenuShortcuts(result), result);
  assert.throws(() => patchPenCanvasMenuShortcuts(source + source), /boundary changed/);
});
