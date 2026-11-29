// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { spawn } from "node:child_process";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { startNativeCapture } from "./native-capture.mjs";
import { resolveSection } from "./sections.mjs";
import { nativeTabletPayload, selectNativeSurface } from "./surface.mjs";

const Directory = path.dirname(fileURLToPath(import.meta.url));
const Operations = new Set([
  "state",
  "run_python",
  "scene",
  "select_object",
  "transform_object",
    "scene_edit",
    "animation",
  "embedded",
  "refresh_ui",
  "frame",
  "input",
  "set_editor",
  "detach",
  "catalog",
  "set_mode",
  "set_workspace",
  "set_scene",
  "set_space",
  "set_ui_property",
  "set_tool",
  "open_ui",
  "native_menu",
  "invoke_operator",
  "resize",
]);
const StaticFiles = { "/": "viewer.html", "/viewer.js": "viewer.js", "/viewer.css": "viewer.css" };

export function findBlenderExecutable() {
  const paths = [
    process.env.KRONOS_BLENDER_BINARY,
    "/Applications/Blender.app/Contents/MacOS/Blender",
    path.join(os.homedir(), ".kronterm/runtimes/blender-poc/Blender.app/Contents/MacOS/Blender"),
  ];
  return paths.find((candidate) => candidate && path.isAbsolute(candidate) && existsSync(candidate));
}

export async function startBlenderHost({
  binary = findBlenderExecutable(),
  scene,
  port = 0,
  directory,
  captureBinary,
  embedded = false,
} = {}) {
  if (!binary || !path.isAbsolute(binary) || !existsSync(binary))
    throw new Error("A local Blender executable is required.");
  if (scene && (!path.isAbsolute(scene) || !/\.blend$/i.test(scene) || !existsSync(scene))) {
    throw new Error("Choose an existing absolute .blend file path.");
  }
  const token = randomBytes(32).toString("hex");
  const root = directory ?? path.join(os.tmpdir(), `kronos-blender-${randomBytes(8).toString("hex")}`);
  await mkdir(root, { recursive: true, mode: 0o700 });
  await chmod(root, 0o700);
  let nativeCapture;
  let socket;
  let serial = 0;
  let child;
  let closed = false;
  const pending = new Map();
  const frames = new Map();
  const sections = new Map();
  let resolving = Promise.resolve();
  function resolve(payload) {
    const result = resolving.catch(() => {}).then(() => resolveSection(call, payload, sections));
    resolving = result;
    return result;
  }
  const candidates = new Set();
  const ready = Promise.withResolvers();
  const accept = net.createServer((candidate) => {
    candidates.add(candidate);
    let buffer = "";
    let authenticated = false;
    candidate.setEncoding("utf8");
    candidate.setTimeout(10_000);
    candidate.on("timeout", () => {
      if (!authenticated) candidate.destroy();
    });
    candidate.on("error", () => {});
    candidate.on("data", (chunk) => {
      buffer += chunk;
      if (buffer.length > 16 * 1024 * 1024) return candidate.destroy();
      let newline;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(newline + 1);
        let data;
        try {
          data = JSON.parse(line);
        } catch {
          candidate.destroy();
          return;
        }
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          candidate.destroy();
          return;
        }
        if (!authenticated) {
          if (data.hello !== token || socket) {
            candidate.destroy();
            return;
          }
          authenticated = true;
          candidate.setTimeout(0);
          socket = candidate;
          ready.resolve();
          continue;
        }
        const job = pending.get(data.id);
        if (!job) continue;
        pending.delete(data.id);
        clearTimeout(job.timeout);
        if (data.error) job.reject(new Error(String(data.error)));
        else job.resolve(data.result);
      }
    });
    candidate.on("close", () => {
      candidates.delete(candidate);
      if (socket !== candidate) return;
      socket = undefined;
      for (const job of pending.values()) {
        clearTimeout(job.timeout);
        job.reject(new Error("Blender disconnected."));
      }
      pending.clear();
    });
  });
  await new Promise((resolve, reject) => {
    accept.once("error", reject);
    accept.listen(0, "127.0.0.1", resolve);
  });
  const rpcPort = accept.address().port;
  function call(operation, payload = {}) {
    if (closed || !socket) return Promise.reject(new Error("Blender is not connected."));
    if (!Operations.has(operation)) return Promise.reject(new Error("Unsupported Blender operation."));
    if (pending.size >= 24) return Promise.reject(new Error("Blender is busy; retry shortly."));
    return new Promise((resolve, reject) => {
      const id = ++serial;
      const timeout = setTimeout(
        () => {
          pending.delete(id);
          reject(new Error("Blender did not respond in time."));
        },
        operation === "run_python" ? 90_000 : 12_000
      );
      pending.set(id, { resolve, reject, timeout });
      socket.write(`${JSON.stringify({ id, operation, payload })}\n`);
    });
  }
  async function request(operation, payload = {}) {
    if (operation === "resolve_section") return resolve(payload);
    if (payload.descriptor) payload = await resolve(payload);
    if (operation === "native_windows") {
      nativeCapture ??= startNativeCapture(child.pid, root, captureBinary);
      return (await nativeCapture).request("windows");
    }
    if (
      operation === "input" &&
      payload.pointerType === "pen" &&
      ["MOUSEMOVE", "LEFTMOUSE", "MIDDLEMOUSE", "RIGHTMOUSE"].includes(payload.type) &&
      process.platform === "darwin"
    ) {
      const state = await call("state");
      const input = nativeTabletPayload(state, payload);
      nativeCapture ??= startNativeCapture(child.pid, root, captureBinary);
      return (await nativeCapture).request("input", input);
    }
    if (operation !== "frame") return call(operation, payload);
    const key = JSON.stringify(payload);
    if (frames.has(key)) return frames.get(key);
    const frame = (async () => {
      if (payload.capture !== "snapshot" && process.platform === "darwin") {
        const state = await call("state");
        const { window, crop } = selectNativeSurface(state, payload);
        nativeCapture ??= startNativeCapture(child.pid, root, captureBinary);
        const result = await (
          await nativeCapture
        ).request("capture", {
          windowId: window.nativeWindowId,
          crop,
          contentWidth: window.width,
          contentHeight: window.height,
        });
        return {
          ...result,
          target: { windowId: window.id, areaId: payload.areaId, regionId: payload.regionId },
        };
      }
      const result = await call("frame", payload);
      if (typeof result.file !== "string" || !/^[a-zA-Z0-9_-]+\.png$/.test(result.file)) {
        throw new Error("Blender returned an invalid frame reference.");
      }
      const data = await readFile(path.join(root, result.file));
      if (data.length > 32_000_000) throw new Error("Blender frame exceeds the preview limit.");
      return { ...result, dataUrl: `data:image/png;base64,${data.toString("base64")}` };
    })();
    frames.set(key, frame);
    try {
      return await frame;
    } finally {
      frames.delete(key);
    }
  }
  function authorized(value) {
    const actual = Buffer.from(typeof value === "string" ? value.replace(/^Bearer /, "") : "");
    const expected = Buffer.from(token);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
  const server = http.createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data: blob:; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'self' file:;"
    );
    const host = req.headers.host;
    if (!host || !/^(127\.0\.0\.1|localhost):\d+$/.test(host)) {
      res.writeHead(403).end();
      return;
    }
    const origin = req.headers.origin;
    if (origin && origin !== `http://${host}`) {
      res.writeHead(403).end();
      return;
    }
    try {
      const url = new URL(req.url, `http://${host}`);
      if (req.method === "GET" && StaticFiles[url.pathname]) {
        const name = StaticFiles[url.pathname];
        res.setHeader(
          "Content-Type",
          name.endsWith("js") ? "text/javascript" : name.endsWith("css") ? "text/css" : "text/html"
        );
        res.end(await readFile(path.join(Directory, name)));
        return;
      }
      if (req.method !== "POST" || url.pathname !== "/api") {
        res.writeHead(404).end();
        return;
      }
      if (!authorized(req.headers.authorization)) {
        res.writeHead(401).end();
        return;
      }
      const chunks = [];
      let length = 0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 524_288) {
          res.writeHead(413).end();
          return;
        }
        chunks.push(chunk);
      }
      const { operation, payload = {} } = JSON.parse(Buffer.concat(chunks).toString());
      if (operation !== "scene" && length > (operation === "run_python" ? 131_072 : 16_384))
        throw new Error("Blender request is too large.");
      const result = await request(operation, payload);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(result));
    } catch (error) {
      res.writeHead(400, { "Content-Type": "application/json" }).end(JSON.stringify({ error: error.message }));
    }
  });
  const close = async () => {
    if (closed) return;
    closed = true;
    child?.kill("SIGTERM");
    if (nativeCapture) {
      try {
        (await nativeCapture).close();
      } catch {}
    }
    for (const candidate of candidates) candidate.destroy();
    candidates.clear();
    accept.close();
    server.close();
    for (const job of pending.values()) {
      clearTimeout(job.timeout);
      job.reject(new Error("Blender stopped."));
    }
    pending.clear();
    if (!directory) await rm(root, { recursive: true, force: true });
  };
  try {
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
    child = spawn(
      binary,
      [
        "--no-window-focus",
        "--disable-autoexec",
        "--enable-event-simulate",
        ...(scene ? [scene] : []),
        "--python",
        path.join(Directory, "bridge.py"),
      ],
      {
        env: {
          ...process.env,
          KRONOS_BLENDER_EMBEDDED: embedded ? "1" : "0",
          KRONOS_BLENDER_RPC_PORT: String(rpcPort),
          KRONOS_BLENDER_TOKEN: token,
          KRONOS_BLENDER_FRAMES_DIR: root,
        },
        stdio: ["ignore", "pipe", "pipe"],
      }
    );
    child.stdout.on("data", (data) => process.stderr.write(data));
    child.stderr.on("data", (data) => process.stderr.write(data));
    child.once("error", (error) => ready.reject(error));
    child.once("exit", () => {
      ready.reject(new Error("Blender exited before connecting."));
      void close();
    });
    const timeout = setTimeout(() => ready.reject(new Error("Blender startup timed out.")), 60_000);
    try {
      await ready.promise;
    } finally {
      clearTimeout(timeout);
    }
    const url = `http://127.0.0.1:${server.address().port}`;
    await writeFile(path.join(root, "connection.json"), JSON.stringify({ url, token }), { mode: 0o600 });
    return { url, token, root, request, close };
  } catch (error) {
    await close();
    throw error;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = Object.fromEntries(
    process.argv.slice(2).reduce((pairs, value, i, all) => {
      if (value.startsWith("--")) pairs.push([value.slice(2), all[i + 1]]);
      return pairs;
    }, [])
  );
  const host = await startBlenderHost({
    binary: options.blender || findBlenderExecutable(),
    scene: options.scene,
    port: Number(options.port || 0),
    directory: options.directory,
    embedded: options.embedded === "true",
  });
  process.stdout.write(
    `${JSON.stringify({ url: host.url, connectionFile: path.join(host.root, "connection.json") })}\n`
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, async () => {
      await host.close();
      process.exit(0);
    });
}
