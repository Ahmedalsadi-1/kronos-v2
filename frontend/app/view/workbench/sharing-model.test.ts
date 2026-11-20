// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { expect, it, vi } from "vitest";
import {
    accessCredentials,
    accessRequest,
    accessRoles,
    accessUsers,
    handoffAccess,
    type AccessBridge,
} from "./sharing-model";

it("keeps only credential metadata and never exposes secrets returned by a backend", () => {
    const credentials = accessCredentials([
        {
            id: "cred1",
            name: "Calendar",
            type: "googleOAuth2Api",
            ownedBy: { id: "project1", name: "Work" },
            sharedWith: [{ id: "project2", name: "Team" }],
            scopes: ["credential:read"],
            data: { refreshToken: "private-refresh" },
            password: "private-password",
            secret: "private-secret",
        },
    ]);
    expect(credentials).toEqual([
        {
            id: "cred1",
            name: "Calendar",
            type: "googleOAuth2Api",
            project: "Work",
            sharedWith: ["Team"],
            scopes: ["credential:read"],
            updatedAt: "",
        },
    ]);
    expect(JSON.stringify(credentials)).not.toContain("private-");
});

it("normalizes backend role namespaces and actual membership state without inventing people", () => {
    expect(
        accessUsers({
            count: 2,
            items: [
                {
                    id: "user1",
                    firstName: "Ada",
                    lastName: "Lovelace",
                    email: "ada@example.com",
                    role: { slug: "global:member", displayName: "Member" },
                    status: "deactivated",
                    projectRelations: [{ id: "project1", name: "Work", role: "project:editor" }],
                },
            ],
        })
    ).toMatchObject({
        count: 2,
        users: [
            {
                id: "user1",
                name: "Ada Lovelace",
                status: "deactivated",
                role: "Member",
                projects: [{ id: "project1", role: "project:editor" }],
            },
        ],
    });
    expect(
        accessRoles({ project: [{ slug: "project:viewer", displayName: "Viewer", scopes: ["workflow:read", 12] }] })
    ).toEqual([
        { slug: "project:viewer", name: "Viewer", kind: "project", description: "", scopes: ["workflow:read"] },
    ]);
    expect(accessUsers({})).toEqual({ users: [], count: 0 });
});

it("requests access metadata through GET and retains backend permission denials", async () => {
    const command = vi.fn().mockResolvedValue({ status: 200, data: { data: [{ id: "cred1" }] } });
    const bridge = { command } as AccessBridge;
    expect(await accessRequest(bridge, "/rest/credentials?includeScopes=true")).toEqual([{ id: "cred1" }]);
    expect(command).toHaveBeenCalledWith("editor-request", {
        input: { route: "/rest/credentials?includeScopes=true", method: "GET" },
    });
    expect(JSON.stringify(command.mock.calls)).not.toContain("includeData");
    command.mockResolvedValue({ status: 403, data: { message: "Role does not permit user listing" } });
    await expect(accessRequest(bridge, "/rest/users")).rejects.toThrow("403: Role does not permit user listing");
});

it("activates the native tab only after successful routing and never dismisses a failed handoff", async () => {
    const events: string[] = [];
    const bridge = {
        command: vi.fn(async () => {
            events.push("routed");
            return {};
        }),
    } as AccessBridge;
    const context = {
        tabId: "tab1",
        hasHost: true,
        activate: (tabId: string, surface: string) => events.push(`${tabId}:${surface}`),
        dismiss: () => events.push("dismissed"),
    };
    await handoffAccess(bridge, "credentials", context);
    expect(events).toEqual(["routed", "tab1:credentials", "dismissed"]);
    expect(bridge.command).toHaveBeenCalledWith("open", { surface: "credentials" });
    const failed = { command: vi.fn().mockRejectedValue(new Error("runtime unavailable")) } as AccessBridge;
    events.length = 0;
    await expect(handoffAccess(failed, "users", context)).rejects.toThrow("runtime unavailable");
    expect(events).toEqual([]);
    await expect(handoffAccess(bridge, "roles", { ...context, hasHost: false })).rejects.toThrow("OS workspace");
    await expect(handoffAccess(bridge, "roles", { ...context, isCurrent: () => false })).rejects.toThrow(
        "workspace changed"
    );
    expect(events).toEqual(["routed"]);
});
