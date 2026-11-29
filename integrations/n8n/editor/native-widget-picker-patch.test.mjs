import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { applyNativeWidgetPicker } from "./native-widget-picker-patch.mjs";
test("places live widget entries in the original scrolling results, uses original search, and patches idempotently", () => {
  const editor = fs.mkdtempSync(path.join(os.tmpdir(), "native-widget-picker-"));
  const relative = "src/features/shared/nodeCreator/components/Panel/NodesListPanel.vue";
  try {
    const file = path.join(editor, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.copyFileSync(new URL("../upstream/packages/frontend/editor-ui/" + relative, import.meta.url), file);
    const original = fs.readFileSync(file, "utf8");
    const originalSearch = original.match(/<SearchBar\b[\s\S]*?\/>/)[0];
    fs.writeFileSync(file, original.replace(originalSearch, "").replace("</header>", `</header>\n${originalSearch}`));
    const creatorFile = path.join(editor, "src/features/shared/nodeCreator/components/NodeCreator.vue");
    fs.writeFileSync(
      creatorFile,
      `<script setup lang="ts">const emit = defineEmits(['closeNodeCreator']);</script><template><button @click="emit('closeNodeCreator')">Close</button></template>`
    );
    applyNativeWidgetPicker(editor);
    const creator = fs.readFileSync(creatorFile, "utf8");
    assert.match(creator, /@click="dismissNativeNodeCreator"/);
    const dismiss = creator.match(/function dismissNativeNodeCreator\(\) \{([\s\S]*?)\n\}/)[1];
    const calls = [];
    new Function("window", "emit", dismiss.replace("window as any", "window"))(
      { __KRONTERM_WORKFLOW_HOST__: { onPickerDismissed: () => calls.push("outer") } },
      () => calls.push("native")
    );
    assert.deepEqual(calls, ["outer", "native"]);
    const source = fs.readFileSync(file, "utf8");
    assert.match(source, /<NodesRenderer\b[^>]*\/>\s*<NativeWorkspaceWidgetSlot/);
    const header = source.match(/<header\b[\s\S]*?<\/header>/)?.[0];
    assert.match(header, /<SearchBar\b/);
    assert.match(header, /:model-value="activeViewStack.search"/);
    assert.match(header, /@update:model-value="onSearch"/);
    assert.equal((source.match(/<SearchBar\b/g) || []).length, 1);
    assert.match(source, /:query="activeViewStack.search"/);
    assert.match(source, /v-if="!isActionsMode && !isAgentsMode && !communityNodeDetails"/);
    const slot = fs.readFileSync(path.join(editor, "src/NativeWorkspaceWidgetSlot.vue"), "utf8");
    assert.match(slot, /tabId: host.tabId/);
    assert.match(slot, /onBeforeUnmount/);
    assert.match(slot, /previousTarget: target.value/);
    applyNativeWidgetPicker(editor);
    assert.equal(fs.readFileSync(file, "utf8"), source);
    assert.equal(fs.readFileSync(creatorFile, "utf8"), creator);
  } finally {
    fs.rmSync(editor, { recursive: true, force: true });
  }
});
