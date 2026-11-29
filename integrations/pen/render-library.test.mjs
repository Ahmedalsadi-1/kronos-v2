// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import { JSDOM } from "jsdom";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("all six KronRender library entries emit their distinct host destinations", () => {
  const dom = new JSDOM('<div data-kronos-pen-library-panel="KronRender"></div>', {
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  const events = [];
  dom.window.eval(readFileSync(new URL("./shell-host.js", import.meta.url), "utf8"));
  const shell = dom.window.createKronosPenShell({ ipc: {} }, (event) => events.push(event), dom.window.document);
  try {
    const expected = [
      ["Media Assets", "assets"],
      ["Workflows", "workflows"],
      ["Apps", "apps"],
      ["Job History", "job-history"],
      ["Nodes", "nodes"],
      ["Model Library", "models"],
    ];
    const buttons = [...dom.window.document.querySelectorAll("[data-kronos-pen-libraries] button")];
    assert.deepEqual(
      buttons.map((button) => button.textContent),
      expected.map(([label]) => label)
    );
    for (const [index, [, library]] of expected.entries()) {
      buttons[index].click();
      const event = events.at(-1);
      assert.equal(event.type, "render-library-open");
      assert.equal(event.library, library);
    }
    assert.equal(
      new Set(events.filter((event) => event.type === "render-library-open").map((event) => event.library)).size,
      6
    );
  } finally {
    shell.dispose();
    dom.window.close();
  }
});
