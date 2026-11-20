// Copyright 2026, KronTerm.
// SPDX-License-Identifier: Apache-2.0
import { afterEach, expect, it, vi } from "vitest";
import { n8nRequestUrl, releaseN8nRequests, requestN8n } from "./n8n-client";
const account = vi.hoisted(() => ({ get: vi.fn(async () => "fixture-cookie"), forget: vi.fn() }));
vi.mock("./workflow-account", () => ({
    workflowAccount: account.get,
    forgetWorkflowSession: account.forget,
    WorkflowBrowserId: "fixture-browser",
}));
const origin = "http://127.0.0.1:56789";
afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    releaseN8nRequests(origin);
});

it("renews editor and Hermes requests through the same scoped authenticated client", async () => {
    const fetchMock = vi
        .spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(new Response("expired", { status: 401 }))
        .mockResolvedValueOnce(Response.json({ data: { id: "workflow" } }));
    const result = await requestN8n(origin, { route: "/rest/workflows/workflow", pushRef: "fixture-push" });
    expect(result).toMatchObject({ status: 200, data: { data: { id: "workflow" } } });
    expect(account.forget).toHaveBeenCalledWith(origin, "fixture-cookie");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
        redirect: "error",
        headers: { cookie: "fixture-cookie", "browser-id": "fixture-browser", "push-ref": "fixture-push" },
    });
    expect(JSON.stringify(result)).not.toContain("fixture-cookie");
});

it("rejects external, traversal and malformed API routes before transmitting credentials", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    for (const route of [
        "https://example.com/rest/login",
        "//example.com/rest/login",
        "/rest/../secret",
        "/rest/%2e%2e/secret",
        "/secret",
        "/rest\\login",
        "/rest/login#ignored",
    ]) {
        expect(() => n8nRequestUrl(origin, route)).toThrow("Invalid editor API route");
    }
    expect(fetchMock).not.toHaveBeenCalled();
});

it("allows verified native credential CRUD/schema/test routes through the existing authenticated bridge", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ data: { id: "credential1" } }));
    const requests = [
        ["GET", "/types/credentials.json"],
        ["GET", "/rest/credentials?includeScopes=true"],
        ["GET", "/rest/credentials/credential1?includeData=true"],
        ["POST", "/rest/credentials"],
        ["PATCH", "/rest/credentials/credential1"],
        ["DELETE", "/rest/credentials/credential1"],
        ["POST", "/rest/credentials/test"],
    ];
    for (const [method, route] of requests) {
        expect(await requestN8n(origin, { route, method })).toMatchObject({ status: 200 });
    }
    expect(fetchMock).toHaveBeenCalledTimes(requests.length);
    for (const [url, options] of fetchMock.mock.calls) {
        expect(new URL(String(url)).origin).toBe(origin);
        expect(options.headers).toMatchObject({ cookie: "fixture-cookie", "browser-id": "fixture-browser" });
    }
});

it("rejects unsupported credential methods and namespace extensions before loading a session", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    for (const [method, route] of [
        ["POST", "/types/credentials.json"],
        ["GET", "/types/credentials.json/private"],
        ["PUT", "/rest/credentials/credential1"],
        ["DELETE", "/rest/credentials"],
        ["GET", "/rest/credentials/test"],
        ["GET", "/rest/credentials/credential1/export"],
        ["POST", "/rest/credentials/credential1/share"],
        ["GET", "/rest/credentials/credential1%2Fexport"],
        ["POST", "/rest/oauth2-credential/auth"],
        ["GET", "/rest/oauth2-credential/arbitrary"],
    ]) {
        await expect(requestN8n(origin, { route, method })).rejects.toThrow("Unsupported credential API");
    }
    expect(account.get).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
});

it("preserves raw binary uploads and download content metadata", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(new Uint8Array([2, 3]), {
            headers: {
                "content-type": "application/octet-stream",
                "content-disposition": "attachment; filename=fixture.bin",
                "set-cookie": "secret",
            },
        })
    );
    const result = await requestN8n(origin, {
        route: "/rest/binary-data",
        method: "POST",
        encoding: "bytes",
        body: [0, 255],
        contentType: "application/octet-stream",
        responseType: "arraybuffer",
    });
    expect(fetchMock.mock.calls[0][1].body).toEqual(new Uint8Array([0, 255]).buffer);
    expect(result).toMatchObject({
        bytes: [2, 3],
        headers: {
            "content-type": "application/octet-stream",
            "content-disposition": "attachment; filename=fixture.bin",
        },
    });
    expect(result.headers).not.toHaveProperty("set-cookie");
});

it("rejects oversized streams while reading rather than after buffering", async () => {
    const cancel = vi.fn();
    const stream = new ReadableStream({
        start(controller) {
            controller.enqueue(new Uint8Array(32 * 1024 * 1024));
            controller.enqueue(new Uint8Array(1));
        },
        cancel,
    });
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(stream));
    await expect(requestN8n(origin, { route: "/rest/executions" })).rejects.toThrow("size limit");
    expect(cancel).toHaveBeenCalledOnce();
});

it("aborts live requests when their runtime is stopped", async () => {
    let started: () => void;
    const ready = new Promise<void>((resolve) => {
        started = resolve;
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(
        async (_url, options) =>
            new Promise((_resolve, reject) => {
                options.signal.addEventListener("abort", () => reject(options.signal.reason), { once: true });
                started();
            })
    );
    const pending = requestN8n(origin, { route: "/rest/executions" });
    await ready;
    releaseN8nRequests(origin);
    await expect(pending).rejects.toThrow();
});
