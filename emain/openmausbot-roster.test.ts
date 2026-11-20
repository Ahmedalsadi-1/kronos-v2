// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { afterEach, expect, it, vi } from "vitest";
import { loadBotWorkspaceRoster } from "./openmausbot-roster";

afterEach(() => vi.unstubAllGlobals());

it("loads only roster metadata and preserves project workspace membership", async () => {
    const request = vi.fn(async () => ({
        ok: true,
        json: async () => ({
            bots: [{ id: "bot-1", name: "Research", cwd: "/bot", messages: ["unused"] }],
            groups: [
                { id: "dm", name: "DM", dm: true, section: "KronOS Project Private", memberIds: ["bot-1"] },
                {
                    id: "project-1",
                    name: "Project",
                    section: "KronOS Project One",
                    memberIds: ["bot-1"],
                    cwd: "/project",
                },
            ],
        }),
    }));
    vi.stubGlobal("fetch", request);
    expect(await loadBotWorkspaceRoster("http://127.0.0.1:9999", "test-owner")).toEqual([
        { id: "bot-1", name: "Research", cwd: "/project", room: { id: "project-1", name: "Project" } },
    ]);
    expect(request).toHaveBeenCalledWith("http://127.0.0.1:9999/api/bots?messages=0", {
        headers: { "X-OpenMausBot-Desktop-Owner": "test-owner" },
        signal: expect.any(AbortSignal),
    });
});

it.each([{}, null, { bots: [], groups: {} }])(
    "rejects malformed rosters without treating them as deleted bots",
    async (state) => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({ ok: true, json: async () => state }))
        );
        await expect(loadBotWorkspaceRoster("http://127.0.0.1:9999", "test-owner")).rejects.toThrow(
            "Agent roster returned an invalid workspace list"
        );
    }
);
