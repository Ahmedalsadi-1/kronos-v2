import { spawn } from "node:child_process";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, hostname } from "node:os";
import { dirname, join } from "node:path";
import { WebSocket, WebSocketServer } from "ws";
import { pairingHostAddress, renderPairingPage } from "./pairing-page.mjs";
import { PhoneAgentBridge, PhoneControlError } from "./phoneagent-adapter.mjs";
import { QrPairing } from "./qr-pairing.mjs";
import { WorkspaceBridge } from "./workspace-bridge.mjs";
import { hostCapabilities as resolveHostCapabilities } from "./host-capabilities.mjs";

const DefaultPort = 4119;
const PairingWindowMs = 60_000;
const PairingCodeTtlMs = 15 * 60_000;
const TokenTtlMs = 30 * 24 * 60 * 60_000;
const MaxBodyBytes = 50 * 1024 * 1024;
const AllowedOrigins = new Set([
  "capacitor://localhost",
  "kronterm://localhost",
  "http://localhost:4174",
  "http://127.0.0.1:4174",
]);

const args = process.argv.slice(2);
const valueAfter = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const hasFlag = (flag) => args.includes(flag);

const listenHost = hasFlag("--lan") ? "0.0.0.0" : "127.0.0.1";
const developmentOpen = hasFlag("--dev-open");
const listenPort = Number.parseInt(valueAfter("--port", process.env.KRONLINK_PORT ?? String(DefaultPort)), 10);
const upstreamOrigin = valueAfter("--upstream", process.env.KRONTERM_AGENT_URL ?? "").replace(/\/$/, "");
const phoneAgentHost = valueAfter("--phoneagent-host", process.env.PHONEAGENT_HOST ?? "127.0.0.1");
const phoneAgentPort = Number.parseInt(valueAfter("--phoneagent-port", process.env.PHONEAGENT_PORT ?? "45678"), 10);
const phoneAgentEnabled = !hasFlag("--disable-phoneagent");
const tokenStorePath = valueAfter(
  "--token-store",
  process.env.KRONLINK_TOKEN_STORE ?? join(homedir(), ".kronterm", "kronlink-tokens.json")
);
const pairingCode = valueAfter(
  "--code",
  process.env.KRONLINK_PAIR_CODE ?? String(randomInt(0, 1_000_000)).padStart(6, "0")
);
const pairingExpiresAt = Date.now() + PairingCodeTtlMs;

if (!Number.isFinite(listenPort) || listenPort < 1024 || listenPort > 65535) {
  throw new Error("--port must be between 1024 and 65535");
}
if (!Number.isFinite(phoneAgentPort) || phoneAgentPort < 1024 || phoneAgentPort > 65535) {
  throw new Error("--phoneagent-port must be between 1024 and 65535");
}
if (!/^\d{6}$/.test(pairingCode)) {
  throw new Error("--code must contain exactly six digits");
}
if (developmentOpen && listenHost !== "127.0.0.1") {
  throw new Error("--dev-open can only listen on 127.0.0.1");
}

const readTokenHashes = () => {
  try {
    const entries = JSON.parse(readFileSync(tokenStorePath, "utf8"));
    const now = Date.now();
    return new Map(
      Array.isArray(entries)
        ? entries.filter(
            (entry) =>
              Array.isArray(entry) && typeof entry[0] === "string" && Number.isFinite(entry[1]) && entry[1] > now
          )
        : []
    );
  } catch {
    return new Map();
  }
};

const tokenHashes = readTokenHashes();
const pairAttempts = new Map();
const gatewayTargets = new Map();
const phoneAgent = phoneAgentEnabled ? new PhoneAgentBridge({ host: phoneAgentHost, port: phoneAgentPort }) : null;
const workspace = new WorkspaceBridge();
const qrPairing = new QrPairing();
const hash = (value) => createHash("sha256").update(value).digest();
const safeEqual = (left, right) => timingSafeEqual(hash(left), hash(right));

const saveTokenHashes = () => {
  mkdirSync(dirname(tokenStorePath), { recursive: true, mode: 0o700 });
  const temporaryPath = `${tokenStorePath}.${process.pid}.tmp`;
  writeFileSync(temporaryPath, JSON.stringify([...tokenHashes.entries()]), { mode: 0o600 });
  renameSync(temporaryPath, tokenStorePath);
  chmodSync(tokenStorePath, 0o600);
};

const responseHeaders = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

const json = (response, statusCode, payload) => {
  const body = JSON.stringify(payload);
  response.writeHead(statusCode, {
    ...responseHeaders,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  response.end(body);
};

const setCors = (request, response) => {
  const origin = request.headers.origin;
  if (!origin) {
    return true;
  }
  if (!AllowedOrigins.has(origin)) {
    return false;
  }
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Vary", "Origin");
  response.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  return true;
};

const readBody = async (request) => {
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > MaxBodyBytes) {
      throw new Error("Request body is too large");
    }
    chunks.push(chunk);
  }
  return chunks.length ? Buffer.concat(chunks) : undefined;
};

const readJson = async (request) => {
  const body = await readBody(request);
  return body?.length ? JSON.parse(body.toString("utf8")) : {};
};

const issueToken = () => {
  const token = randomBytes(32).toString("base64url");
  tokenHashes.set(hash(token).toString("hex"), Date.now() + TokenTtlMs);
  saveTokenHashes();
  return token;
};

const isAuthorized = (request) => {
  if (developmentOpen && ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(request.socket.remoteAddress)) {
    return true;
  }
  const authorization = request.headers.authorization ?? "";
  if (!authorization.startsWith("Bearer ")) {
    return false;
  }
  const token = authorization.slice("Bearer ".length);
  const key = hash(token).toString("hex");
  const expiresAt = tokenHashes.get(key);
  if (!expiresAt) {
    return false;
  }
  if (expiresAt < Date.now()) {
    tokenHashes.delete(key);
    saveTokenHashes();
    return false;
  }
  return true;
};

const isLoopbackRequest = (request) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(request.socket.remoteAddress);
const isLocalPairingRequest = (request) =>
  isLoopbackRequest(request) &&
  [`127.0.0.1:${listenPort}`, `localhost:${listenPort}`, `[::1]:${listenPort}`].includes(request.headers.host);

const hostCapabilities = (agentReady, phoneAvailable, hermes = false) => {
  return resolveHostCapabilities(agentReady, phoneAvailable, hermes, workspace.available);
};

const canAttemptPair = (request) => {
  const address = request.socket.remoteAddress ?? "unknown";
  const now = Date.now();
  const recent = (pairAttempts.get(address) ?? []).filter((timestamp) => now - timestamp < PairingWindowMs);
  recent.push(now);
  pairAttempts.set(address, recent);
  return recent.length <= 5;
};

const upstreamHeaders = (request, body) => ({
  Accept: typeof request.headers.accept === "string" ? request.headers.accept : "application/json",
  ...(body
    ? {
        "Content-Type":
          typeof request.headers["content-type"] === "string" ? request.headers["content-type"] : "application/json",
      }
    : {}),
  ...(process.env.KRONTERM_AGENT_AUTH ? { Authorization: process.env.KRONTERM_AGENT_AUTH } : {}),
  ...(process.env.KRONTERM_AGENT_COOKIE ? { Cookie: process.env.KRONTERM_AGENT_COOKIE } : {}),
  ...(process.env.KRONTERM_AGENT_X_AUTHKEY ? { "x-authkey": process.env.KRONTERM_AGENT_X_AUTHKEY } : {}),
  ...(process.env.KRONTERM_HERMES_TOKEN ? { "X-Hermes-Session-Token": process.env.KRONTERM_HERMES_TOKEN } : {}),
});

const proxyHttp = async (request, response, pathname) => {
  if (!upstreamOrigin) throw new Error("Configure --upstream or KRONTERM_AGENT_URL with a compatible agent API host");
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : await readBody(request);
  const upstreamResponse = await fetch(`${upstreamOrigin}${pathname}`, {
    method: request.method,
    headers: upstreamHeaders(request, body),
    body,
    signal: AbortSignal.timeout(15 * 60_000),
  });
  const contentType = upstreamResponse.headers.get("content-type") ?? "application/octet-stream";
  if (contentType.includes("text/event-stream") && upstreamResponse.body) {
    response.writeHead(upstreamResponse.status, {
      ...responseHeaders,
      "Content-Type": contentType,
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    for await (const chunk of upstreamResponse.body) {
      if (!response.write(Buffer.from(chunk))) {
        await new Promise((resolve) => response.once("drain", resolve));
      }
    }
    response.end();
    return;
  }
  let responseBody = Buffer.from(await upstreamResponse.arrayBuffer());
  if (pathname.startsWith("/api/kronoscode/gateway-ticket") && contentType.includes("application/json")) {
    const ticket = JSON.parse(responseBody.toString("utf8"));
    if (typeof ticket.wsUrl === "string") {
      const upstreamWebSocketUrl = new URL(ticket.wsUrl, upstreamOrigin);
      const gatewayTicket = upstreamWebSocketUrl.searchParams.get("ticket");
      if (gatewayTicket) {
        gatewayTargets.set(gatewayTicket, {
          url: upstreamWebSocketUrl.toString(),
          expiresAt: Number(ticket.expiresAt) || Date.now() + 60_000,
        });
      }
      ticket.wsUrl = `${upstreamWebSocketUrl.pathname}${upstreamWebSocketUrl.search}`;
      responseBody = Buffer.from(JSON.stringify(ticket));
    }
  }
  response.writeHead(upstreamResponse.status, {
    ...responseHeaders,
    "Content-Type": contentType,
    "Content-Length": responseBody.length,
  });
  response.end(responseBody);
};

const checkUpstream = async () => {
  if (!upstreamOrigin) return "unconfigured";
  try {
    const hermes = await fetch(`${upstreamOrigin}/api/sessions?limit=1&min_messages=0`, {
      headers: upstreamHeaders({ headers: {} }, undefined),
      signal: AbortSignal.timeout(3_000),
    }).catch(() => null);
    if (hermes?.ok) {
      const data = await hermes.json().catch(() => null);
      if (Array.isArray(data?.sessions) && data.sessions.every((session) => typeof session?.id === "string"))
        return "hermes";
    }
    const response = await fetch(`${upstreamOrigin}/api/session`, {
      headers: upstreamHeaders({ headers: {} }, undefined),
      signal: AbortSignal.timeout(3_000),
    });
    if (!response.ok) {
      return [404, 405].includes(response.status) ? "incompatible" : "unavailable";
    }
    const payload = await response.json().catch(() => null);
    const sessions = [payload, payload?.sessions, payload?.data].find(Array.isArray);
    return sessions?.every((session) => typeof session?.id === "string" && session.id) ? "ready" : "incompatible";
  } catch {
    return "unavailable";
  }
};

const server = createServer(async (request, response) => {
  try {
    if (!setCors(request, response)) {
      return json(response, 403, { error: "Origin is not allowed" });
    }
    if (request.method === "OPTIONS") {
      response.writeHead(204, responseHeaders);
      return response.end();
    }

    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    if (request.method === "GET" && url.pathname === "/health") {
      const [upstream, phoneControl] = await Promise.all([
        checkUpstream(),
        phoneAgent?.status() ?? Promise.resolve({ available: false, provider: "disabled" }),
      ]);
      const ready = upstream === "ready" || upstream === "hermes";
      const reachable = ready || upstream === "incompatible" || phoneControl.available || workspace.available;
      const detail = ready
        ? "KronOS Agent is ready"
        : upstream === "incompatible"
          ? "This host does not expose the iPhone session API. Connect a compatible Labs host."
          : upstream === "unconfigured"
            ? "Configure a compatible Labs host with --upstream to use iPhone chat."
            : "The iPhone session API is unavailable. Check the upstream host and its credentials.";
      return json(response, reachable ? 200 : 503, {
        connected: ready,
        ready,
        engine: upstream === "hermes" ? "Hermes" : ready ? "KronosCode" : undefined,
        service: "KronLink Host",
        hostName: hostname(),
        detail,
        error: reachable ? undefined : detail,
        capabilities: hostCapabilities(ready, phoneControl.available, upstream === "hermes"),
        phoneControl,
        workspaceAvailable: workspace.available,
      });
    }

    if (request.method === "GET" && url.pathname === "/pair") {
      if (!isLocalPairingRequest(request)) return json(response, 403, { error: "Open pairing on this Mac" });
      const qr = qrPairing.issue();
      const page = await renderPairingPage({
        baseUrl: pairingHostAddress(listenPort),
        code: pairingCode,
        expiresAt: qr.expiresAt,
        ticket: qr.ticket,
        hostName: hostname(),
        workspaceAvailable: workspace.available,
      });
      response.writeHead(200, { ...responseHeaders, "Content-Type": "text/html; charset=utf-8" });
      return response.end(page);
    }
    if (request.method === "GET" && url.pathname === "/pair/status") {
      if (!isLocalPairingRequest(request)) return json(response, 403, { error: "Open pairing status on this Mac" });
      return json(response, 200, { state: qrPairing.status(url.searchParams.get("ticket")) });
    }
    if (request.method === "POST" && url.pathname === "/v1/pair/qr") {
      if (!canAttemptPair(request)) return json(response, 429, { error: "Too many pairing attempts" });
      const body = await readJson(request);
      if (!qrPairing.consume(body.ticket))
        return json(response, 401, {
          error: "This QR code is expired or has already been used. Scan a new code on your Mac.",
        });
      const [upstream, phoneControl] = await Promise.all([checkUpstream(), phoneAgent?.status()]);
      return json(response, 200, {
        token: issueToken(),
        hostName: hostname(),
        expiresAt: Date.now() + TokenTtlMs,
        capabilities: hostCapabilities(
          upstream === "ready" || upstream === "hermes",
          phoneControl?.available,
          upstream === "hermes"
        ),
      });
    }
    if (request.method === "POST" && url.pathname === "/v1/pair") {
      if (!canAttemptPair(request)) {
        return json(response, 429, { error: "Too many pairing attempts" });
      }
      if (Date.now() > pairingExpiresAt) {
        return json(response, 410, { error: "Pairing code expired; restart the connector" });
      }
      const body = await readJson(request);
      if (typeof body.code !== "string" || !safeEqual(body.code, pairingCode)) {
        return json(response, 401, { error: "Pairing code is incorrect" });
      }
      const [upstream, phoneControl] = await Promise.all([checkUpstream(), phoneAgent?.status()]);
      return json(response, 200, {
        token: issueToken(),
        hostName: hostname(),
        expiresAt: Date.now() + TokenTtlMs,
        capabilities: hostCapabilities(
          upstream === "ready" || upstream === "hermes",
          phoneControl?.available,
          upstream === "hermes"
        ),
      });
    }

    const internalPhoneRoute = url.pathname.startsWith("/internal/phone/");
    const mobilePhoneRoute = url.pathname.startsWith("/v1/phone/");
    if (internalPhoneRoute || mobilePhoneRoute) {
      if (!phoneAgent) {
        return json(response, 503, { error: "PhoneAgent integration is disabled", code: "phoneagent_disabled" });
      }
      if (internalPhoneRoute && !isLoopbackRequest(request)) {
        return json(response, 403, { error: "Internal phone tools are loopback-only" });
      }
      if (mobilePhoneRoute && !isAuthorized(request)) {
        return json(response, 401, { error: "Pair this computer again" });
      }
      const route = url.pathname.replace(/^\/(?:internal|v1)\/phone\//, "");
      if (request.method === "GET" && route === "status") {
        return json(response, 200, await phoneAgent.status());
      }
      if (request.method === "GET" && route === "context") {
        const actor = internalPhoneRoute ? "kronoscode" : "iphone-user";
        return json(response, 200, await phoneAgent.execute({ method: "get_context", actor }));
      }
      if (request.method === "GET" && route === "audit") {
        return json(response, 200, { events: phoneAgent.auditSnapshot() });
      }
      if (request.method === "POST" && route === "lease" && mobilePhoneRoute) {
        const body = await readJson(request);
        return json(response, 200, phoneAgent.grantLease(body.durationMs, "iphone-user"));
      }
      if (request.method === "DELETE" && route === "lease" && mobilePhoneRoute) {
        return json(response, 200, phoneAgent.releaseLease("iphone-user"));
      }
      if (request.method === "POST" && route === "action") {
        const body = await readJson(request);
        const actor = internalPhoneRoute ? "kronoscode" : "iphone-user";
        return json(
          response,
          200,
          await phoneAgent.execute({
            method: body.method,
            params: body.params,
            actor,
            confirmCritical: body.confirmCritical === true && mobilePhoneRoute,
          })
        );
      }
      return json(response, 404, { error: "Phone control route not found" });
    }

    if (!url.pathname.startsWith("/api/")) {
      return json(response, 404, { error: "Route not found" });
    }
    if (!isAuthorized(request)) {
      return json(response, 401, { error: "Pair this computer again" });
    }
    if (request.method === "POST" && url.pathname === "/api/hermes/gateway-ticket") {
      if (!upstreamOrigin) return json(response, 503, { error: "Configure the Hermes upstream first" });
      const ticket = randomBytes(32).toString("base64url");
      const expiresAt = Date.now() + 60_000;
      const target = new URL("/api/ws", upstreamOrigin);
      target.protocol = target.protocol === "https:" ? "wss:" : "ws:";
      if (process.env.KRONTERM_HERMES_TOKEN) target.searchParams.set("token", process.env.KRONTERM_HERMES_TOKEN);
      for (const [key, value] of gatewayTargets) if (value.expiresAt < Date.now()) gatewayTargets.delete(key);
      gatewayTargets.set(ticket, { url: target.toString(), expiresAt });
      return json(response, 200, { wsUrl: `/api/hermes/gateway?ticket=${ticket}`, expiresAt });
    }
    if (url.pathname.startsWith("/api/mobile/workspace/")) {
      const route = url.pathname.slice("/api/mobile/workspace/".length);
      if (request.method === "GET" && route === "snapshot") return json(response, 200, await workspace.snapshot());
      if (request.method === "GET" && route === "frame")
        return json(response, 200, await workspace.frame(url.searchParams.get("block") || undefined));
      if (request.method === "POST" && route === "control")
        return json(response, 200, await workspace.control(await readJson(request)));
      if (request.method === "POST" && route === "input")
        return json(response, 200, await workspace.input(await readJson(request)));
      if (request.method === "POST" && route === "open")
        return json(response, 200, await workspace.open((await readJson(request)).widget));
      return json(response, 404, { error: "Workspace action not found" });
    }
    await proxyHttp(request, response, `${url.pathname}${url.search}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!response.headersSent) {
      if (error instanceof PhoneControlError) {
        json(response, error.statusCode, { error: message, code: error.code, ...error.detail });
      } else {
        json(response, /too large/i.test(message) ? 413 : 502, { error: message });
      }
    } else {
      response.destroy();
    }
  }
});

const webSocketServer = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 * 1024 });
const safeCloseCode = (code, fallback) =>
  Number.isInteger(code) && code >= 1000 && code <= 4999 && ![1004, 1005, 1006, 1015].includes(code) ? code : fallback;

server.on("upgrade", (request, socket, head) => {
  const requestUrl = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
  const gatewayPath = ["/global/gateway", "/api/kronoscode/gateway", "/api/hermes/gateway"].includes(
    requestUrl.pathname
  );
  const gatewayTicket = requestUrl.searchParams.get("ticket");
  const target = gatewayTicket ? gatewayTargets.get(gatewayTicket) : undefined;
  if (
    !gatewayPath ||
    !target ||
    target.expiresAt < Date.now() ||
    (request.headers.origin && !AllowedOrigins.has(request.headers.origin))
  ) {
    if (gatewayTicket) {
      gatewayTargets.delete(gatewayTicket);
    }
    socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }
  gatewayTargets.delete(gatewayTicket);
  webSocketServer.handleUpgrade(request, socket, head, (client) => {
    const upstream = new WebSocket(target.url, {
      maxPayload: 8 * 1024 * 1024,
      headers: upstreamHeaders({ headers: {} }),
    });
    const queued = [];

    client.on("message", (data, binary) => {
      if (upstream.readyState === WebSocket.OPEN) {
        upstream.send(data, { binary });
      } else if (upstream.readyState === WebSocket.CONNECTING) {
        if (queued.length >= 64) {
          client.close(1009, "Gateway queue is full");
          return;
        }
        queued.push({ data, binary });
      }
    });
    upstream.on("open", () => {
      for (const message of queued.splice(0)) {
        upstream.send(message.data, { binary: message.binary });
      }
    });
    upstream.on("message", (data, binary) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data, { binary });
      }
    });
    client.on("close", (code, reason) => {
      if (upstream.readyState < WebSocket.CLOSING) {
        upstream.close(safeCloseCode(code, 1000), reason.toString().slice(0, 120));
      }
    });
    upstream.on("close", (code, reason) => {
      if (client.readyState < WebSocket.CLOSING) {
        client.close(safeCloseCode(code, 1011), reason.toString().slice(0, 120));
      }
    });
    client.on("error", () => upstream.close(1011, "Phone gateway failed"));
    upstream.on("error", (error) => {
      console.warn(`KronLink gateway failed: ${error.message}`);
      client.close(1011, "KronosCode gateway failed");
    });
  });
});

server.listen(listenPort, listenHost, () => {
  if (hasFlag("--open")) {
    const pageUrl = `http://127.0.0.1:${listenPort}/pair`;
    const command = process.platform === "darwin" ? "open" : process.platform === "win32" ? "explorer.exe" : "xdg-open";
    const openBrowser = () => {
      const child = spawn(command, [pageUrl], { stdio: "ignore", detached: true });
      child.on("error", () => console.warn(`Open pairing on this computer: ${pageUrl}`));
      child.unref();
    };
    if (workspace.available) {
      void workspace.run(["web", "open", pageUrl]).catch(() => openBrowser());
    } else openBrowser();
  }
  const displayHost = listenHost === "0.0.0.0" ? "<this-computer-ip>" : listenHost;
  console.log(`KronLink Host: http://${displayHost}:${listenPort}`);
  if (listenHost === "0.0.0.0") console.log(`Pair by QR: http://127.0.0.1:${listenPort}/pair`);
  console.log(
    developmentOpen
      ? "Authorization: loopback development mode"
      : `Pairing code: ${pairingCode} (expires in 15 minutes)`
  );
  console.log(`KronosCode: ${upstreamOrigin}`);
  console.log(phoneAgent ? `PhoneAgent: auto-detecting ${phoneAgentHost}:${phoneAgentPort}` : "PhoneAgent: disabled");
});
