// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ComponentContext } from "./component-context";

const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("./os-pen-bot-runtime", () => ({ nativeBotGateway: async () => ({ request: mocks.request }) }));
vi.mock("./component-lab-approval", async () => {
    const { atom } = await import("nanostores");
    return { ComponentSessions: atom({ chat: "session" }) };
});
vi.mock("./approved-context-compaction", () => ({ ApprovedContextCompaction: () => <div>Context categories</div> }));
vi.mock("@hermes/store/compaction", async () => {
    const { atom } = await import("nanostores");
    return { $compactingSessions: atom({}) };
});
const states = vi.hoisted(() => ({ store: null as any }));
vi.mock("@hermes/store/session-states", async () => {
    const { atom } = await import("nanostores");
    states.store = atom({});
    return { $sessionStates: states.store };
});

it("refreshes context on usage events and opening the panel without idle requests", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.useFakeTimers();
    mocks.request.mockResolvedValue({ categories: [], context_used: 100, context_max: 1000 });
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () =>
            root.render(
                <ComponentContext editorDocument={document} conversationId="chat" running={false} model="model" />
            )
        );
        expect(mocks.request).toHaveBeenCalledOnce();
        await act(async () => vi.advanceTimersByTime(60000));
        expect(mocks.request).toHaveBeenCalledOnce();
        await act(async () => states.store.set({ session: { usage: { context_used: 200, context_max: 1000 } } }));
        expect(mocks.request).toHaveBeenCalledTimes(2);
        await act(async () => host.querySelector<HTMLButtonElement>("button").click());
        expect(document.querySelector('[role="dialog"]')).not.toBeNull();
        expect(mocks.request).toHaveBeenCalledTimes(3);
        await act(async () =>
            root.render(<ComponentContext editorDocument={document} conversationId="chat" running model="model" />)
        );
        await act(async () => states.store.set({ session: { usage: { context_used: 300, context_max: 1000 } } }));
        expect(mocks.request).toHaveBeenCalledTimes(3);
        await act(async () =>
            root.render(
                <ComponentContext editorDocument={document} conversationId="chat" running={false} model="model" />
            )
        );
        expect(mocks.request).toHaveBeenCalledTimes(4);
    } finally {
        await act(async () => root.unmount());
        host.remove();
        vi.useRealTimers();
        vi.unstubAllGlobals();
    }
});
