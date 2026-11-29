// Copyright 2026, KronTerm.
// SPDX-License-Identifier: Apache-2.0
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
export function applyNativeWidgetPicker(editor) {
  const creatorFile = path.join(editor, "src/features/shared/nodeCreator/components/NodeCreator.vue");
  if (fs.existsSync(creatorFile)) {
    let creator = fs.readFileSync(creatorFile, "utf8");
    if (!creator.includes("function dismissNativeNodeCreator()")) {
      creator = creator.replace(
        "</script>",
        `
function dismissNativeNodeCreator() {
  (window as any).__KRONTERM_WORKFLOW_HOST__?.onPickerDismissed?.();
  emit('closeNodeCreator');
}
</script>`
      );
    }
    creator = creator.replace("@click=\"emit('closeNodeCreator')\"", '@click="dismissNativeNodeCreator"');
    fs.writeFileSync(creatorFile, creator);
  }
  fs.copyFileSync(
    fileURLToPath(new URL("./NativeWorkspaceWidgetSlot.vue", import.meta.url)),
    path.join(editor, "src/NativeWorkspaceWidgetSlot.vue")
  );
  fs.copyFileSync(
    fileURLToPath(new URL("./native-widget-connection.mjs", import.meta.url)),
    path.join(editor, "src/kronterm-native-widget-connection.mjs")
  );
  const canvasFile = path.join(editor, "src/features/workflows/canvas/components/Canvas.vue");
  if (fs.existsSync(canvasFile)) {
    let canvas = fs.readFileSync(canvasFile, "utf8");
    if (!canvas.includes("dispatchNativeWidgetConnection(event")) {
      const marker = "function onConnectEnd(event?: MouseEvent) {";
      if (!canvas.includes(marker)) throw new Error("Original connection-end handler changed.");
      canvas = canvas.replace(
        '<script setup lang="ts">',
        '<script setup lang="ts">\nimport { dispatchNativeWidgetConnection } from "@/kronterm-native-widget-connection.mjs";'
      );
      canvas = canvas.replace(
        marker,
        marker +
          "\n  if (!connectedHandle.value) dispatchNativeWidgetConnection(event, (window as any).__KRONTERM_WORKFLOW_HOST__, connectingHandle.value);"
      );
      fs.writeFileSync(canvasFile, canvas);
    }
  }
  const file = path.join(editor, "src/features/shared/nodeCreator/components/Panel/NodesListPanel.vue");
  let source = fs.readFileSync(file, "utf8");
  const marker = '<div :class="$style.renderedItems">';
  if (!source.includes(marker) || !source.includes('<script setup lang="ts">'))
    throw Error("Original node picker result layout changed.");
  if (!source.includes("import NativeWorkspaceWidgetSlot"))
    source = source.replace(
      '<script setup lang="ts">',
      '<script setup lang="ts">\nimport NativeWorkspaceWidgetSlot from "@/NativeWorkspaceWidgetSlot.vue";'
    );
  const searchBar = source.match(/<SearchBar\b[\s\S]*?\/>/)?.[0];
  if (!searchBar || !source.includes("</header>")) throw Error("Original node picker search layout changed.");
  const header = source.match(/<header\b[\s\S]*?<\/header>/)?.[0];
  if (!header?.includes("<SearchBar")) {
    source = source.replace(searchBar, "").replace("</header>", `${searchBar}\n</header>`);
  }
  source = source.replace(/\s*<NativeWorkspaceWidgetSlot\b[\s\S]*?\/>/g, "");
  const nodes = /<NodesRenderer\b[^>]*\/>/;
  if (!nodes.test(source)) throw Error("Original node renderer changed.");
  source = source.replace(
    nodes,
    '$&\n<NativeWorkspaceWidgetSlot v-if="!isActionsMode && !isAgentsMode && !communityNodeDetails" :query="activeViewStack.search" />'
  );
  fs.writeFileSync(file, source);
}
