// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import assert from "node:assert/strict";
import { chmod, mkdtemp, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { startBlenderHost } from "./host.mjs";

test("host authenticates local requests and closes its owned process", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "blender-host-test-"));
  const binary = path.join(directory, "fake-blender");
  await writeFile(
    binary,
    `#!${process.execPath}
const net = require('node:net');
const socket = net.connect(Number(process.env.KRONOS_BLENDER_RPC_PORT), '127.0.0.1');
socket.setEncoding('utf8');
socket.on('connect', () => socket.write(JSON.stringify({hello:process.env.KRONOS_BLENDER_TOKEN})+'\\n'));
let buffer='';
socket.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end=buffer.indexOf('\\n'))>=0) {
        const job=JSON.parse(buffer.slice(0,end)); buffer=buffer.slice(end+1);
        socket.write(JSON.stringify({id:job.id,result:{version:'fixture',operation:job.operation}})+'\\n');
    }
});
socket.on('close',()=>process.exit(0));
`
  );
  await chmod(binary, 0o700);
  let host;
  try {
    host = await startBlenderHost({ binary });
    const post = (headers, body = { operation: "state" }) =>
      fetch(`${host.url}/api`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
      });
    assert.equal((await post({})).status, 401);
    const authorization = `Bearer ${host.token}`;
    assert.equal((await post({ authorization, origin: "https://untrusted.example" })).status, 403);
    const hostileHostStatus = await new Promise((resolve, reject) => {
      const req = http.get(host.url, { headers: { host: "untrusted.example" } }, (response) => {
        response.resume();
        resolve(response.statusCode);
      });
      req.on("error", reject);
    });
    assert.equal(hostileHostStatus, 403);
    assert.equal((await post({ authorization }, { operation: "eval" })).status, 400);
    const response = await post({ authorization });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { version: "fixture", operation: "state" });
    await host.close();
    await assert.rejects(host.request("state"), /not connected/);
  } finally {
    await host?.close();
    await rm(directory, { recursive: true, force: true });
  }
});
