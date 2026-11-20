// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const asar = require("@electron/asar");
const root = path.resolve(process.argv[2]);
const project = fileURLToPath(new URL("../", import.meta.url));
const secrets = [];
for (const file of [
  path.join(os.homedir(), ".hermes/.env"),
  path.join(project, ".env"),
  path.join(project, ".env.local"),
]) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^\s*(?:export\s+)?([A-Z_]*(?:KEY|SECRET|TOKEN|PASSWORD)[A-Z_]*)\s*=\s*(.+?)\s*$/);
    if (!match || /PUBLISHABLE|PUBLIC|ANON/.test(match[1])) continue;
    const value = match[2].replace(/^['"]|['"]$/g, "");
    if (value.length >= 20) secrets.push(Buffer.from(value));
  }
}
const credentialPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/,
  /\bGOCSPX-[A-Za-z0-9_-]{20,}\b/,
  /\bsk-(?:proj-|ant-)[A-Za-z0-9_-]{35,}\b/,
];
let files = 0;
const findings = [];
function inspect(name, bytes) {
  files++;
  if (
    (/(^|\/)\.env(?:\.[^/]*)?$/i.test(name) && !/\.(?:example|sample|template)$/i.test(name)) ||
    /(^|\/)(?:auth\.json|kronos-account[^/]*\.json|cookies\.sqlite|History|Login Data)$/i.test(name) ||
    /(^|\/)(?:\.hermes|\.kronterm|electron-userdata)\//i.test(name)
  ) {
    findings.push({ file: name, reason: "personal profile file" });
  }
  if (secrets.some((secret) => bytes.includes(secret))) {
    findings.push({ file: name, reason: "matches a local private credential" });
  }
  if (bytes.length <= 30_000_000 && credentialPatterns.some((pattern) => pattern.test(bytes.toString("utf8")))) {
    findings.push({ file: name, reason: "private credential pattern; review required" });
  }
}
function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) {
      const target = fs.realpathSync(file);
      if (target !== root && !target.startsWith(root + path.sep)) {
        findings.push({ file: path.relative(root, file), reason: "external symlink" });
      }
    } else if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && entry.name === "app.asar") {
      for (const member of asar.listPackage(file)) {
        const relative = member.replace(/^\//, "");
        const info = asar.statFile(file, relative);
        if (!info.files && !info.link) inspect(`app.asar/${relative}`, asar.extractFile(file, relative));
      }
    } else if (entry.isFile()) inspect(path.relative(root, file), fs.readFileSync(file));
  }
}
walk(root);
console.log(JSON.stringify({ filesScanned: files, localCredentialsChecked: secrets.length, findings }, null, 2));
if (findings.length) process.exitCode = 1;
