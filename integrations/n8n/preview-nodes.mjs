import { spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as sass from "sass";
import ts from "typescript";

const root = path.dirname(fileURLToPath(import.meta.url));
const workspace = path.resolve(root, "../..");
const editor = path.join(root, "upstream/packages/frontend/editor-ui");
const output = path.join(workspace, "public/workflow-node-preview");
fs.copyFileSync(path.join(root, "editor/node-preview.ts"), path.join(editor, "src/kronterm-node-preview.ts"));
fs.writeFileSync(
  path.join(editor, "vite.node-preview.config.mts"),
  `
import { mergeConfig, defineConfig } from 'vite';
import native from './vite.kronterm.config.mts';
import { resolve } from 'node:path';
export default mergeConfig(native, defineConfig({build:{outDir:${JSON.stringify(output)},
lib:{entry:resolve('src/kronterm-node-preview.ts'),formats:['es'],fileName:()=> 'preview.js',cssFileName:'editor'}}}));
`
);
const build =
  process.argv.includes("--no-build") && fs.existsSync(path.join(output, "preview.js"))
    ? { status: 0 }
    : spawnSync(
        process.execPath,
        [path.join(editor, "node_modules/vite/bin/vite.js"), "build", "--config", "vite.node-preview.config.mts"],
        {
          cwd: editor,
          stdio: "inherit",
          env: { ...process.env, NODE_ENV: "production" },
        }
      );
if (build.status !== 0) process.exit(build.status || 1);
for (const file of fs.readdirSync(output).filter((name) => name.endsWith(".css"))) {
  const target = path.join(output, file);
  fs.writeFileSync(
    target,
    fs
      .readFileSync(target, "utf8")
      .replaceAll("body:not([data-theme])", ":host(:not([data-theme]))")
      .replace(/body\[data-theme=([^\]]+)\]/g, ":host([data-theme=$1])")
      .replaceAll(":root", ":host")
      .replace(/(?<![\w-])body(?![\w-])/g, ":host")
      .replace(/(?<![\w-])html(?![\w-])/g, ":host")
      .replace(/(?<![\w(])\[data-theme=([^\]]+)\]/g, ":host([data-theme=$1])")
  );
}
const packages = [
  ["n8n-nodes-base", path.join(root, "upstream/packages/nodes-base")],
  ["@n8n/n8n-nodes-langchain", path.join(root, "upstream/packages/@n8n/nodes-langchain")],
];
const descriptions = packages.flatMap(([namespace, directory], index) => {
  const file = path.join(directory, "dist/types/nodes.json");
  if (!fs.existsSync(file)) return [];
  const known = JSON.parse(fs.readFileSync(path.join(directory, "dist/known/nodes.json"), "utf8"));
  return JSON.parse(fs.readFileSync(file, "utf8")).map((node) => ({
    ...node,
    name: `${namespace}.${node.name}`,
    iconBasePath: `node-icons/${index}/${path.dirname(known[node.name]?.sourcePath ?? "dist/nodes")}`,
  }));
});
const require = createRequire(import.meta.url);
for (const filename of fs.readdirSync(path.join(root, "nodes")).filter((name) => name.endsWith(".node.js"))) {
  const constructors = Object.values(require(path.join(root, "nodes", filename)));
  for (const Constructor of constructors) {
    if (typeof Constructor !== "function") continue;
    const description = new Constructor().description;
    if (description) descriptions.push({ ...description, name: `CUSTOM.${description.name}` });
  }
}
const popup = () => fs.readFileSync(path.join(workspace, "frontend/app/tab/os-workflow-popup.css"), "utf8");
const initialPopupCss = popup();
const frameCss = () => fs.readFileSync(path.join(workspace, "frontend/app/tab/workflow-popup-frame.css"), "utf8");
const initialFrameCss = frameCss();
const source = fs
  .readFileSync(path.join(workspace, "frontend/app/tab/os-workflow-slot-style.ts"), "utf8")
  .replace(
    'import workflowPopupCss from "./os-workflow-popup.css?raw";',
    `const workflowPopupCss = ${JSON.stringify(initialPopupCss)};`
  )
  .replace(
    'import workflowFrameCss from "./workflow-popup-frame.css?raw";',
    `const workflowFrameCss = ${JSON.stringify(initialFrameCss)};`
  );
const module = await import(
  `data:text/javascript,${encodeURIComponent(ts.transpile(source, { module: ts.ModuleKind.ES2020 }))}`
);
const shellCss = sass.compile(path.join(workspace, "frontend/app/tab/os-workspace.scss"), {
  logger: sass.Logger.silent,
}).css;
const server = http.createServer((request, response) => {
  const url = new URL(request.url, "http://127.0.0.1");
  if (url.pathname.startsWith("/commands/")) {
    const directory = path.join(workspace, "public/workflow-command-preview");
    const filename = path.resolve(directory, url.pathname.slice("/commands/".length) || "kronflow-commands.html");
    if (!filename.startsWith(directory + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
      response.writeHead(404);
      response.end("Command preview has not been built.");
      return;
    }
    response.setHeader(
      "Content-Type",
      filename.endsWith(".html")
        ? "text/html"
        : filename.endsWith(".js")
          ? "application/javascript"
          : filename.endsWith(".css")
            ? "text/css"
            : "application/octet-stream"
    );
    fs.createReadStream(filename).pipe(response);
    return;
  }
  if (url.pathname === "/") {
    response.setHeader("Content-Type", "text/html");
    response.end(fs.readFileSync(path.join(root, "editor/node-preview.html"), "utf8"));
    return;
  }
  if (url.pathname === "/catalog.json") {
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify(descriptions));
    return;
  }
  if (url.pathname === "/shell.css") {
    response.setHeader("Content-Type", "text/css");
    response.end(shellCss);
    return;
  }
  if (url.pathname === "/frame.css") {
    response.setHeader("Content-Type", "text/css");
    response.end(frameCss());
    return;
  }
  if (url.pathname === "/slot.css") {
    response.setHeader("Content-Type", "text/css");
    response.end(
      module.getWorkflowSlotStyle("details").replace(initialPopupCss, popup()).replace(initialFrameCss, frameCss())
    );
    return;
  }
  if (url.pathname === "/picker.css") {
    response.setHeader("Content-Type", "text/css");
    response.end(
      module.getWorkflowSlotStyle("inspector").replace(initialPopupCss, popup()).replace(initialFrameCss, frameCss())
    );
    return;
  }
  const icon = url.pathname.match(/^\/node-icons\/(\d+)\/(.+\.(?:svg|png|webp))$/);
  const packagedIcon = packages.find(([namespace]) => url.pathname.startsWith(`/icons/${namespace}/`));
  const directory = packagedIcon?.[1] ?? (icon && packages[Number(icon[1])]?.[1]);
  const iconPath = packagedIcon ? url.pathname.slice(`/icons/${packagedIcon[0]}/`.length) : icon?.[2];
  if (directory && /\.(svg|png|webp)$/.test(iconPath)) {
    const file = path.resolve(directory, iconPath);
    if (file.startsWith(directory + path.sep) && fs.existsSync(file)) {
      response.setHeader(
        "Content-Type",
        file.endsWith(".svg") ? "image/svg+xml" : file.endsWith(".png") ? "image/png" : "image/webp"
      );
      fs.createReadStream(file).pipe(response);
      return;
    }
  }
  const filename = path.resolve(output, `.${url.pathname}`);
  if (!filename.startsWith(output + path.sep) || !fs.existsSync(filename) || !fs.statSync(filename).isFile()) {
    response.writeHead(404);
    response.end("Not found");
    return;
  }
  response.setHeader(
    "Content-Type",
    filename.endsWith(".css")
      ? "text/css"
      : filename.endsWith(".js")
        ? "application/javascript"
        : "application/octet-stream"
  );
  fs.createReadStream(filename).pipe(response);
});
server.listen(7355, "127.0.0.1", () =>
  console.log(`Actual KronFlow nodes: http://127.0.0.1:7355 (${descriptions.length} node versions)`)
);
