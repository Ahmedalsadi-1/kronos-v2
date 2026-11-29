// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { execFile, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

export async function startNativeCapture(pid, directory, binary) {
  if (process.platform !== "darwin") throw new Error("Native Blender capture currently requires macOS.");
  if (!Number.isInteger(pid) || pid <= 0) throw new Error("A managed Blender process is required.");
  if (!binary) {
    binary = path.join(directory, "native-capture");
    await promisify(execFile)(
      "/usr/bin/swiftc",
      ["-parse-as-library", "-O", fileURLToPath(new URL("native-capture.swift", import.meta.url)), "-o", binary],
      { timeout: 120_000 }
    );
  }
  if (!existsSync(binary)) throw new Error("The native Blender capture helper is missing.");
  const child = spawn(binary, [String(pid)], { stdio: ["pipe", "pipe", "pipe"] });
  const pending = new Map();
  let serial = 0,
    buffer = "",
    closed = false;
  const rejectAll = (error) => {
    closed = true;
    for (const job of pending.values()) {
      clearTimeout(job.timer);
      job.reject(error);
    }
    pending.clear();
  };
  child.once("error", rejectAll);
  child.once("exit", () => rejectAll(new Error("Native Blender capture stopped.")));
  child.stderr.on("data", () => {});
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffer += chunk;
    if (buffer.length > 48_000_000) {
      child.kill();
      rejectAll(new Error("Native capture response exceeded its limit."));
      return;
    }
    let end;
    while ((end = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 1);
      try {
        const value = JSON.parse(line),
          job = pending.get(value.id);
        if (!job) continue;
        pending.delete(value.id);
        clearTimeout(job.timer);
        if (value.error) job.reject(new Error(value.error));
        else job.resolve(value.result);
      } catch {
        child.kill();
        rejectAll(new Error("Invalid native capture response."));
      }
    }
  });
  return {
    request(operation, payload = {}) {
      if (closed) return Promise.reject(new Error("Native capture is closed."));
      if (!["capture", "windows", "input"].includes(operation))
        return Promise.reject(new Error("Unknown native capture operation."));
      if (pending.size >= 8) return Promise.reject(new Error("Native capture is busy."));
      const id = ++serial;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error("Native capture timed out. Check screen recording access for KronOS."));
        }, 12000);
        pending.set(id, { resolve, reject, timer });
        child.stdin.write(JSON.stringify({ ...payload, id, operation }) + "\n");
      });
    },
    close() {
      child.kill();
      rejectAll(new Error("Native capture closed."));
    },
  };
}
