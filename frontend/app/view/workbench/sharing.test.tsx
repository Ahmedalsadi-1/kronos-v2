// @vitest-environment jsdom
// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SharingSection, VaultSection } from "./sharing";

const { backend } = vi.hoisted(() => ({ backend: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ hermesApi: backend }) }));
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
    (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    backend.mockReset();
    localStorage.clear();
    backend.mockImplementation(async (request) => {
        if (request.body.operation === "connect") return { running: true };
        const input = request.body.input;
        if (input.route === "/types/credentials.json") return { status: 200, data: [] };
        if (input.route === "/rest/users")
            return {
                status: 200,
                data: {
                    data: {
                        count: 1,
                        items: [
                            {
                                id: "user1",
                                firstName: "Ada",
                                email: "ada@example.com",
                                role: { slug: "global:member", displayName: "Member" },
                                projectRelations: [{ id: "project1", name: "Team", role: "project:editor" }],
                            },
                        ],
                    },
                },
            };
        if (input.route === "/rest/roles")
            return {
                status: 200,
                data: {
                    data: {
                        project: [
                            {
                                slug: "project:editor",
                                displayName: "Editor",
                                scopes: ["workflow:read", "workflow:update"],
                            },
                        ],
                    },
                },
            };
        if (input.route === "/rest/credentials?includeScopes=true")
            return {
                status: 200,
                data: {
                    data: [
                        {
                            id: "cred1",
                            name: "Calendar login",
                            type: "googleOAuth2Api",
                            ownedBy: { name: "Team" },
                            data: { refreshToken: "DO_NOT_RENDER_SECRET" },
                            password: "NEVER_COPY",
                        },
                    ],
                },
            };
        throw new Error("Unexpected access operation");
    });
});
afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
});
function button(label: string) {
    const found = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
        (item) => item.getAttribute("aria-label") === label || item.textContent?.trim() === label
    );
    if (!found) throw new Error(`Missing access button: ${label}`);
    return found;
}

it("connects real workflow members/roles after an explicit click and keeps permission scope visible", async () => {
    await act(async () => root.render(<SharingSection scope="sharing-ui" />));
    expect(backend).not.toHaveBeenCalled();
    await act(async () => button("Connect KronFlow").click());
    expect(backend).toHaveBeenCalledWith(expect.objectContaining({ body: { operation: "connect" } }));
    expect(host.textContent).toContain("Local workspace documents and tasks are not published");
    await act(async () => button("View member Ada").click());
    expect(host.querySelector('[aria-label="Access details"]').textContent).toContain("project:editor");
    await act(async () => button("Roles 1").click());
    await act(async () => button("View role Editor").click());
    expect(host.querySelector('[aria-label="Access details"]').textContent).toContain("workflow:update");
    expect(
        backend.mock.calls.every(
            ([request]) => request.body.operation === "connect" || request.body.input.method === "GET"
        )
    ).toBe(true);
});

it("renders credential metadata without requesting, persisting or displaying secret values", async () => {
    await act(async () => root.render(<VaultSection scope="vault-ui" />));
    expect(backend).not.toHaveBeenCalled();
    await act(async () => button("Connect KronFlow").click());
    await act(async () => button("View credential Calendar login").click());
    expect(host.textContent).toContain("googleOAuth2Api");
    expect(host.textContent).toContain("Protected in KronFlow");
    expect(host.textContent).not.toContain("DO_NOT_RENDER_SECRET");
    expect(host.textContent).not.toContain("NEVER_COPY");
    expect(localStorage.length).toBe(0);
    expect(JSON.stringify(backend.mock.calls)).not.toContain("includeData");
    expect(host.querySelector('input[type="password"]')).toBeNull();
});

it("surfaces denied team access instead of showing a fabricated team", async () => {
    backend.mockImplementation(async (request) =>
        request.body.operation === "connect"
            ? { running: true }
            : { status: 403, data: { message: "Forbidden by current role" } }
    );
    await act(async () => root.render(<SharingSection scope="denied-ui" />));
    await act(async () => button("Connect KronFlow").click());
    expect(host.querySelector('[role="alert"]').textContent).toContain("403: Forbidden by current role");
    expect(host.querySelector(".kw-member-row")).toBeNull();
});
