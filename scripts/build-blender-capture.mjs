// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { execFile } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { promisify } from "node:util";

if (process.platform !== "darwin") process.exit(0);
const arch = process.argv[2] || process.arch;
if (!["arm64", "x64"].includes(arch)) throw new Error("Unknown Blender capture architecture");
await mkdir("dist/native", { recursive: true });
await promisify(execFile)(
  "/usr/bin/swiftc",
  [
    "-parse-as-library",
    "-O",
    "-target",
    `${arch === "x64" ? "x86_64" : "arm64"}-apple-macosx14.0`,
    "integrations/blender/native-capture.swift",
    "-o",
    `dist/native/blender-capture.${arch}`,
  ],
  { timeout: 120_000 }
);
