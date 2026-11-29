// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { afterEach, expect, test, vi } from "vitest";
import { makePenNativeToolClient } from "./pen-native-tool-client";

afterEach(() => vi.unstubAllGlobals());
const Bridge = { nativeUrl: "http://127.0.0.1:1/native", token: "fixture-token" };

test("Pi retries a transient discovery failure with the same owned caller", async () => {
    const fetch = vi
        .fn()
        .mockRejectedValueOnce(new Error("connection reset"))
        .mockResolvedValueOnce(Response.json({ tools: [{ name: "workbench_query" }] }));
    vi.stubGlobal("fetch", fetch);
    const request = makePenNativeToolClient(Bridge, new AbortController().signal);
    await expect(request({ method: "list" })).resolves.toMatchObject({ tools: [{ name: "workbench_query" }] });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][0]).toBe(fetch.mock.calls[0][0]);
    expect(fetch.mock.calls[1][1].headers).toEqual(fetch.mock.calls[0][1].headers);
    expect(fetch.mock.calls[1][1].body).toEqual(fetch.mock.calls[0][1].body);
});

test("Pi sends discovered tools to live server authorization rather than an old local catalog", async () => {
    const fetch = vi
        .fn()
        .mockResolvedValueOnce(Response.json({ tools: [] }))
        .mockResolvedValueOnce(Response.json({ content: [{ type: "text", text: "ready" }] }));
    vi.stubGlobal("fetch", fetch);
    const request = makePenNativeToolClient(Bridge, new AbortController().signal);
    await request({ method: "list" });
    const payload = { method: "call", name: "blender_state", arguments: {} };
    await expect(request(payload)).resolves.toMatchObject({ content: [{ text: "ready" }] });
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual(payload);
});

test("Pi never retries a mutation, an authorization denial or an aborted discovery", async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new Error("connection reset"));
    vi.stubGlobal("fetch", fetch);
    const controller = new AbortController();
    const request = makePenNativeToolClient(Bridge, controller.signal);
    await expect(request({ method: "call", name: "workbench_save" })).rejects.toThrow("connection reset");
    expect(fetch).toHaveBeenCalledTimes(1);
    fetch.mockResolvedValueOnce(Response.json({ error: "authority ended" }, { status: 401 }));
    await expect(request({ method: "scope" })).rejects.toThrow("authority ended");
    expect(fetch).toHaveBeenCalledTimes(2);
    controller.abort();
    await expect(request({ method: "list" })).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(2);
});

test("Pi does not retry a non-JSON authorization refusal", async () => {
    const fetch = vi.fn().mockResolvedValue(new Response("denied", { status: 403 }));
    vi.stubGlobal("fetch", fetch);
    const request = makePenNativeToolClient(Bridge, new AbortController().signal);
    await expect(request({ method: "list" })).rejects.toThrow();
    expect(fetch).toHaveBeenCalledOnce();
});
