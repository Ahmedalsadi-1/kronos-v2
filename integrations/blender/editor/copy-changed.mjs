// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export async function writeChanged(target, value) {
  const bytes = Buffer.from(value);
  const previous = await readFile(target).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (previous?.equals(bytes)) return;
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}

export async function copyChanged(source, target) {
  if ((await stat(source)).isDirectory()) {
    await mkdir(target, { recursive: true });
    for (const name of await readdir(source)) await copyChanged(path.join(source, name), path.join(target, name));
    return;
  }
  await writeChanged(target, await readFile(source));
}
