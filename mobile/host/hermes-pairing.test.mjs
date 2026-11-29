import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { WebSocket, WebSocketServer } from "ws";

test("pairs to current Hermes, protects its token, and issues single-use gateway tickets", async () => {
  const secret = "test-hermes-runtime-secret";
  const upstream = createServer((request, response) => {
    assert.equal(request.headers["x-hermes-session-token"], secret);
    response.setHeader("Content-Type", "application/json");
    response.end(
      JSON.stringify(request.url.startsWith("/api/sessions") ? { sessions: [{ id: "conversation-1" }] } : {})
    );
  });
  const wsServer = new WebSocketServer({ noServer: true });
  upstream.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url, "http://localhost");
    assert.equal(url.searchParams.get("token"), secret);
    wsServer.handleUpgrade(request, socket, head, (client) => client.on("message", (data) => client.send(data)));
  });
  await new Promise((resolve) => upstream.listen(0, "127.0.0.1", resolve));
  const reservation = createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port;
  await new Promise((resolve) => reservation.close(resolve));
  const directory = await mkdtemp(join(tmpdir(), "kronos-hermes-test-"));
  const child = spawn(
    process.execPath,
    [
      new URL("./kronlink-host.mjs", import.meta.url).pathname,
      "--port",
      String(port),
      "--code",
      "123456",
      "--disable-phoneagent",
      "--upstream",
      `http://127.0.0.1:${upstream.address().port}`,
      "--token-store",
      join(directory, "tokens.json"),
    ],
    {
      env: { ...process.env, KRONTERM_HERMES_TOKEN: secret, WAVETERM_JWT: "", WAVETERM_TABID: "" },
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  const sockets = [];
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Connector did not start")), 10_000);
      child.stdout.on("data", (chunk) => {
        if (chunk.toString().includes("KronLink Host:")) {
          clearTimeout(timer);
          resolve();
        }
      });
      child.once("error", reject);
    });
    const origin = `http://127.0.0.1:${port}`;
    const untrustedStatus = await new Promise((resolve, reject) => {
      const request = httpRequest(`${origin}/pair`, { headers: { Host: `untrusted.test:${port}` } }, (response) => {
        response.resume();
        resolve(response.statusCode);
      });
      request.on("error", reject);
      request.end();
    });
    assert.equal(untrustedStatus, 403);
    const health = await (await fetch(`${origin}/health`)).json();
    assert.equal(health.engine, "Hermes");
    assert.deepEqual(health.capabilities, ["kronoscode"]);
    const route = `${origin}/api/hermes/gateway-ticket`;
    assert.equal((await fetch(route, { method: "POST" })).status, 401);
    const identity = await (
      await fetch(`${origin}/v1/pair`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: '{"code":"123456"}',
      })
    ).json();
    const page = await (await fetch(`${origin}/pair`)).text();
    const pairingLink = new URL(page.match(/href="(kronterm:[^"]+)"/)[1].replaceAll("&amp;", "&"));
    const qrTicket = pairingLink.searchParams.get("ticket");
    assert.match(qrTicket, /^[A-Za-z0-9_-]{43}$/);
    const exchange = () =>
      fetch(`${origin}/v1/pair/qr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket: qrTicket }),
      });
    const scanned = await exchange();
    assert.equal(scanned.status, 200);
    assert.equal(typeof (await scanned.json()).token, "string");
    assert.equal((await exchange()).status, 401);
    assert.equal((await (await fetch(`${origin}/pair/status?ticket=${qrTicket}`)).json()).state, "paired");
    const ticket = await (
      await fetch(route, { method: "POST", headers: { Authorization: `Bearer ${identity.token}` } })
    ).json();
    assert.doesNotMatch(JSON.stringify(ticket), new RegExp(secret));
    const target = new URL(ticket.wsUrl, origin);
    target.protocol = "ws:";
    const socket = new WebSocket(target);
    sockets.push(socket);
    await once(socket, "open");
    socket.send("live gateway frame");
    assert.equal((await once(socket, "message"))[0].toString(), "live gateway frame");
    const replay = new WebSocket(target);
    sockets.push(replay);
    await new Promise((resolve) => {
      replay.once("unexpected-response", (_request, response) => {
        assert.equal(response.statusCode, 401);
        response.resume();
        replay.terminate();
        resolve();
      });
      replay.on("error", () => {});
    });
  } finally {
    for (const socket of sockets) socket.terminate();
    for (const socket of wsServer.clients) socket.terminate();
    if (child.exitCode == null) {
      const exit = once(child, "exit");
      child.kill();
      await exit;
    }
    wsServer.close();
    await new Promise((resolve) => upstream.close(resolve));
    await rm(directory, { recursive: true, force: true });
  }
});
