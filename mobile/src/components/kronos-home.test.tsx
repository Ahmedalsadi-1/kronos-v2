import type { ComponentProps } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { Surface } from "../types";
import { KronosHome } from "./kronos-home";

const setup = async (overrides: Partial<ComponentProps<typeof KronosHome>> = {}) => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    const props: ComponentProps<typeof KronosHome> = {
        page: "home",
        connected: false,
        sessions: [],
        surfaces: [],
        previews: {},
        onPage: vi.fn(),
        onSession: vi.fn(),
        onNewChat: vi.fn(),
        onHosts: vi.fn(),
        onSettings: vi.fn(),
        onArtifacts: vi.fn(),
        onWorkspace: vi.fn(),
        onOpenSurface: vi.fn(),
        onBrowser: vi.fn(),
        onSandbox: vi.fn(),
        ...overrides,
    };
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => root.render(<KronosHome {...props} />));
    return {
        props,
        container,
        close: async () => {
            await act(async () => root.unmount());
            container.remove();
        },
    };
};

it("shows honest disconnected states and routes remote tools to pairing", async () => {
    const { props, container, close } = await setup();
    try {
        expect(container.textContent).toContain("No artifacts yet.");
        expect(container.textContent).toContain("Mac not connected");
        expect(container.querySelectorAll("img")).toHaveLength(0);
        await act(async () =>
            Array.from(container.querySelectorAll("button"))
                .find((b) => b.textContent?.includes("Open browser"))!
                .click()
        );
        expect(props.onHosts).toHaveBeenCalledOnce();
        expect(props.onBrowser).not.toHaveBeenCalled();
    } finally {
        await close();
    }
});

it("opens the actual latest artifact, existing browser, and most recent conversation", async () => {
    const artifact = { id: "file", kind: "file", title: "Design review", updatedAt: 20 } as Surface;
    const browser = { id: "web", kind: "browser", title: "App preview", status: "live" } as Surface;
    const recent = { id: "new", title: "Recent work", time: { updated: 50 } };
    const { props, container, close } = await setup({
        connected: true,
        sessions: [{ id: "old", time: { updated: 2 } }, recent],
        surfaces: [{ ...artifact, id: "older", updatedAt: 1 }, artifact, browser],
    });
    try {
        await act(async () =>
            Array.from(container.querySelectorAll("button"))
                .find((b) => b.textContent?.includes("Open artifact"))!
                .click()
        );
        expect(props.onOpenSurface).toHaveBeenLastCalledWith(artifact);
        await act(async () =>
            Array.from(container.querySelectorAll("button"))
                .find((b) => b.textContent?.includes("Open browser"))!
                .click()
        );
        expect(props.onOpenSurface).toHaveBeenLastCalledWith(browser);
        expect(props.onBrowser).not.toHaveBeenCalled();
        await act(async () =>
            Array.from(container.querySelectorAll("button"))
                .find((b) => b.textContent?.includes("Resume"))!
                .click()
        );
        expect(props.onSession).toHaveBeenCalledWith(recent);
    } finally {
        await close();
    }
});

it("searches saved conversations without changing their identities", async () => {
    const session = { id: "session-42", title: "Canvas layout" };
    const { props, container, close } = await setup({
        page: "sessions",
        connected: true,
        sessions: [session, { id: "other", title: "Release notes" }],
    });
    try {
        const input = container.querySelector("input")!;
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "canvas");
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        expect(container.textContent).not.toContain("Release notes");
        await act(async () =>
            Array.from(container.querySelectorAll("button"))
                .find((b) => b.textContent?.includes("Canvas layout"))!
                .click()
        );
        expect(props.onSession).toHaveBeenCalledWith(session);
    } finally {
        await close();
    }
});
