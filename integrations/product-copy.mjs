// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0
import ts from "typescript";

export function rebrandEditorCopy(source) {
  if (!/hermes|pen\.dev|\bn8n\b|comfyui/i.test(source)) return source;
  const ast = ts.createSourceFile("editor.js", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const edits = [];
  const brand = (text) =>
    text
      .replace(/\bHermes(?: Desktop| Agent)?\b/gi, "KronOS Agent")
      .replace(/pen\.dev/gi, "KronOS Canvas")
      .replace(/\bn8n\b/gi, "Workflows")
      .replace(/\bComfyUI\b/gi, "KronRender");
  const visit = (node) => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      const text = node.text;
      if (typeof text === "string" && /hermes|pen\.dev|\bn8n\b|comfyui/i.test(text)) {
        const parent = node.parent;
        const key = ts.isPropertyAssignment(parent) ? parent.name.getText(ast).replace(/^["']|["']$/g, "") : "";
        const technical =
          (ts.isPropertyAssignment(parent) && parent.name === node) ||
          /^(?:https?:|wss?:|application\/|web application\/|\/|\^)/.test(text) ||
          /^(?:className|class|id|key|type|provider|source|url|href|src|path)$/.test(key) ||
          /^@keyframes|hermes\s+(?:-|gateway|profiles|config|curator|pets|project|update|sessions)/i.test(text) ||
          (ts.isCallExpression(parent) &&
            /(?:includes|startsWith|endsWith|replace|replaceAll|querySelector|setItem|open)$/.test(
              parent.expression.getText(ast)
            ));
        const visible =
          /^(?:value|defaultMessage|description|title|name|productName|label|error|content|children|aria-label|alt)$/.test(
            key
          ) ||
          (/\s/.test(text) && text.length < 1500 && !/[{};]|=>/.test(text));
        if (!technical && visible) {
          const start = node.getStart(ast);
          const raw = source.slice(start, node.end);
          // Links inside translation markup remain functional.
          const next = raw
            .split(/(<[^>]+>)/g)
            .map((part) => (part.startsWith("<") ? part : brand(part)))
            .join("");
          if (next !== raw) edits.push({ start, end: node.end, next });
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  for (const { start, end, next } of edits.sort((a, b) => b.start - a.start))
    source = source.slice(0, start) + next + source.slice(end);
  return source;
}
