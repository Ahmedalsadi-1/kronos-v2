// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { OSPenRunView } from "./os-pen-run-view";

vi.mock("./browser-tab-preview", () => ({ captureBrowserTab: vi.fn(async () => undefined) }));
vi.mock("@hermes/store/subagents", async () => {
    const { atom } = await import("nanostores");
    return {
        $subagentsBySession: atom({
            session: [
                {
                    id: "Research bot",
                    parentId: null,
                    goal: "Inspect the workspace",
                    status: "running",
                    startedAt: 1000,
                    updatedAt: 2000,
                    stream: [],
                    filesRead: [],
                    filesWritten: [],
                },
            ],
        }),
    };
});
afterEach(() => vi.unstubAllGlobals());
it("renders the original Loop and Tree presentations from real run-shaped state and switches views", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        }
    );
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} })) as any;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () =>
            root.render(
                <OSPenRunView
                    conversationId="conversation"
                    runs={
                        new Map([
                            [
                                "conversation",
                                {
                                    sessionId: "session",
                                    since: 1000,
                                    rows: [{ id: "main", goal: "Workspace screenshot", detail: "", status: "running", since: 1000, imageUrl: "data:image/png;base64,YQ==" }],
                                    agent: { name: "KronOS Agent", goal: "Review workspace", status: "running" },
                                    checkpoints: [{ id: "read", title: "Read workspace", status: "running", at: 200, imageUrl: "data:image/png;base64,Yg==" }],
                                },
                            ],
                        ])
                    }
                />
            )
        );
        expect(host.querySelector(".ui-alpc")).toBeTruthy();
        expect(host.querySelector(".ui-alpc").textContent).toContain("Read workspace");
        expect(host.querySelector(".ui-alpc__art-pic img")?.getAttribute("src")).toBe("data:image/png;base64,YQ==");
        const step = host.querySelector<HTMLButtonElement>(".ui-alpc__step");
        expect(step.style.width).toBe("260px");
        await act(async () => step.focus());
        expect(document.querySelector('.ui-alpc__card img')?.getAttribute("src")).toBe("data:image/png;base64,Yg==");
        const tree = [...host.querySelectorAll("button")].find((button) => button.textContent.includes("Tree"));
        await act(async () => tree.click());
        expect(tree.getAttribute("aria-pressed")).toBe("true");
        expect(host.querySelector('[aria-label="Selected agent"]')).toBeNull();
        expect(host.querySelector('.ui-agtc .pen-run-screenshot img')?.getAttribute("src")).toBe("data:image/png;base64,YQ==");
        expect(host.querySelector(".ui-agtc")).toBeTruthy();
        expect(host.querySelector(".ui-agtc").textContent).toContain("Research bot");
        expect(host.querySelector(".ui-agtc").textContent).toContain("KronOS Agent");
    } finally {
        await act(async () => root.unmount());
        host.remove();
    }
});
