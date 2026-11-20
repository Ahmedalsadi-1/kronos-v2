// @vitest-environment jsdom

import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { SkillsSection } from "./skills";

const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/store/global", () => ({ getApi: () => ({ hermesApi: mocks.request }) }));
beforeAll(() => Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }));
afterAll(() => {
    delete (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT;
});

it("loads real profile capabilities, reads instructions, and keeps a rejected toggle unchanged", async () => {
    mocks.request.mockImplementation(async (request) => {
        if (request.path === "/api/profiles") return { profiles: [{ name: "default" }, { name: "research" }] };
        if (request.path === "/api/profiles/active") return { current: "research" };
        if (request.path === "/api/skills")
            return [{ name: "review", category: "code", description: "Review changes", enabled: true }];
        if (request.path === "/api/tools/toolsets") return [];
        if (request.path === "/api/mcp/servers") return { servers: [] };
        if (request.path.startsWith("/api/skills/content")) return { content: "Use the actual repository diff." };
        if (request.path === "/api/skills/toggle") throw new Error("Runtime disconnected");
        throw new Error("Unexpected request " + request.path);
    });
    const node = document.createElement("div");
    document.body.append(node);
    const root = createRoot(node);
    try {
        await act(async () => {
            root.render(createElement(SkillsSection, { scope: "real-profile-test" }));
        });
        expect(node.textContent).toContain("Review changes");
        expect(mocks.request.mock.calls.find(([request]) => request.path === "/api/skills")[0].profile).toBe(
            "research"
        );
        await act(async () => {
            node.querySelector<HTMLButtonElement>(".kw-skills-open").click();
        });
        expect(node.textContent).toContain("Use the actual repository diff.");
        const toggle = node.querySelector<HTMLButtonElement>('[role="switch"]');
        await act(async () => {
            toggle.click();
        });
        expect(toggle.getAttribute("aria-checked")).toBe("true");
        expect(node.textContent).toContain("Runtime disconnected");
    } finally {
        await act(async () => root.unmount());
        node.remove();
    }
});

it("does not render a slow previous-profile response in a newly selected profile", async () => {
    let resolveOld: (value: unknown) => void;
    const pending = new Promise((resolve) => {
        resolveOld = resolve;
    });
    mocks.request.mockImplementation(async (request) => {
        if (request.path === "/api/profiles") return { profiles: [{ name: "default" }, { name: "research" }] };
        if (request.path === "/api/profiles/active") return { current: "default" };
        if (request.path === "/api/skills")
            return request.profile === "default"
                ? pending
                : [{ name: "Research only", category: "analysis", description: "Current profile", enabled: true }];
        if (request.path === "/api/tools/toolsets") return [];
        if (request.path === "/api/mcp/servers") return { servers: [] };
        throw new Error("Unexpected request " + request.path);
    });
    const node = document.createElement("div");
    document.body.append(node);
    const root = createRoot(node);
    try {
        await act(async () => {
            root.render(createElement(SkillsSection, { scope: "profile-race" }));
        });
        const profile = node.querySelector<HTMLSelectElement>('select[aria-label="Capabilities profile"]');
        await act(async () => {
            profile.value = "research";
            profile.dispatchEvent(new Event("change", { bubbles: true }));
        });
        expect(node.textContent).toContain("Research only");
        await act(async () => {
            resolveOld([{ name: "Old profile", category: "old", description: "Stale result", enabled: true }]);
        });
        expect(node.textContent).not.toContain("Old profile");
        expect(node.textContent).toContain("Research only");
        await act(async () => {
            node.querySelector<HTMLButtonElement>('button[aria-label="Refresh capabilities"]').click();
        });
        expect(node.querySelector<HTMLSelectElement>('select[aria-label="Capabilities profile"]').value).toBe(
            "research"
        );
        const reads = mocks.request.mock.calls.filter(([request]) => request.path === "/api/skills");
        expect(reads[reads.length - 1][0].profile).toBe("research");
    } finally {
        await act(async () => root.unmount());
        node.remove();
    }
});
