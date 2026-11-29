// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSPenBotConversations } from "./os-pen-bot-conversations";

vi.mock("@hermes/plugins/bots/upstream/hermes-bot-mode.js", async () => {
    const { atom } = await import("nanostores");
    return { botConversationRooms: atom({ room: { members: ["default"] } }) };
});

vi.mock("./os-pen-bot-runtime", () => ({ initializeNativeBotRuntime: vi.fn() }));

vi.mock("@hermes/plugins/bots/conversations", () => ({
    BotConversations: ({ onClose }) => <button onClick={onClose}>Back to chat</button>,
}));

it("follows full-chat bounds, occludes live widgets, and stays open when media changes the chat layout", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        }
    );
    let nextFrame: FrameRequestCallback;
    const paints = vi.fn();
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
        paints();
        nextFrame = callback;
        return 1;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const host = document.createElement("section");
    const frame = document.createElement("iframe");
    document.body.append(host, frame);
    const doc = frame.contentDocument;
    doc.body.innerHTML = "<main data-chat-fullscreen></main>";
    vi.spyOn(doc.querySelector("main"), "getBoundingClientRect").mockReturnValue(new DOMRect(200, 48, 900, 700));
    vi.spyOn(frame, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1200, 800));
    vi.spyOn(host, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1200, 800));
    const flush = async () => {
        await act(async () => {
            await Promise.resolve();
        });
        if (!nextFrame) return;
        const callback = nextFrame;
        nextFrame = undefined;
        await act(async () => callback(0));
    };
    const root = createRoot(host);
    const close = vi.fn();
    try {
        await act(async () => root.render(<OSPenBotConversations editorDocument={doc} onClose={close} />));
        expect(close).not.toHaveBeenCalled();
        doc.documentElement.setAttribute("data-kronos-full-chat", "");
        await flush();
        const overlay = host.querySelector<HTMLElement>("[data-live-block-occluder]");
        expect(overlay.style.left).toBe("200px");
        expect(overlay.style.top).toBe("48px");
        expect(overlay.style.visibility).toBe("visible");
        expect(close).not.toHaveBeenCalled();
        doc.documentElement.removeAttribute("data-kronos-full-chat");
        await flush();
        expect(close).not.toHaveBeenCalled();
        expect(host.querySelector("[data-live-block-occluder]")).toBeNull();
        expect(overlay.style.visibility).toBe("hidden");
        doc.documentElement.setAttribute("data-kronos-full-chat", "");
        await flush();
        expect(overlay.style.visibility).toBe("visible");
        const mediaTab = doc.createElement("div");
        mediaTab.dataset.kronosChatTabs = "";
        mediaTab.innerHTML = "<button>Media</button>";
        doc.body.append(mediaTab);
        mediaTab.querySelector("button").click();
        expect(close).not.toHaveBeenCalled();
        const spotlight = doc.createElement("main");
        spotlight.dataset.agentSpotlight = "";
        doc.body.append(spotlight);
        vi.spyOn(spotlight, "getBoundingClientRect").mockReturnValue(new DOMRect(200, 48, 450, 700));
        await flush();
        expect(overlay.style.width).toBe("900px");
        await flush();
        const count = paints.mock.calls.length;
        await flush();
        expect(paints).toHaveBeenCalledTimes(count);
        expect(nextFrame).toBeUndefined();
        const content = doc.createElement("span");
        doc.querySelector("main").append(content);
        content.style.opacity = "0.5";
        await flush();
        expect(paints).toHaveBeenCalledTimes(count);
        const transition = (type: string) => {
            const event = new doc.defaultView.Event(type, { bubbles: true });
            Object.defineProperty(event, "propertyName", { value: "transform" });
            doc.querySelector("main").dispatchEvent(event);
        };
        await act(async () => transition("transitionrun"));
        await flush();
        expect(nextFrame).toBeDefined();
        await act(async () => transition("transitioncancel"));
        await flush();
        expect(nextFrame).toBeUndefined();
    } finally {
        await act(async () => root.unmount());
        host.remove();
        frame.remove();
        vi.unstubAllGlobals();
    }
});
