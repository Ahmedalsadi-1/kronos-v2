// @vitest-environment jsdom
import { sendToGroupChat, stopBotConversation } from "@hermes/plugins/bots/upstream/hermes-bot-mode.js";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSPenNativeConversation } from "./os-pen-native-conversation";

vi.mock("./os-chat-opening", () => ({ OSChatOpening: () => null }));
vi.mock("@hermes/plugins/bots/upstream/hermes-bot-mode.js", () => ({
    botConversationRooms: { get: () => ({}) },
    sendToGroupChat: vi.fn(),
    stopBotConversation: vi.fn(),
}));

it("binds the native chat renderer to its own room and cleans up on tab switches", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
    });
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            disconnect() {}
        }
    );
    window.matchMedia = vi.fn(() => ({ matches: true, addEventListener() {}, removeEventListener() {} }) as any);
    HTMLElement.prototype.scrollTo = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const host = document.createElement("div");
    const frame = document.createElement("iframe");
    document.body.append(host, frame);
    const doc = frame.contentDocument;
    const view = doc.defaultView as any;
    view.HTMLElement.prototype.scrollTo = vi.fn();
    view.__kronosNativeChatReady = true;
    const root = createRoot(host);
    const members = [{ name: "planner", title: "Planner" }];
    const room = { title: "Side chat", members: ["planner"], kind: "side" as const, running: false, log: [] };
    try {
        await act(async () =>
            root.render(<OSPenNativeConversation editorDocument={doc} id="side" room={room} members={members} />)
        );
        const surface = view.__kronosChatSurfaces.get("side");
        expect(surface.host.ownerDocument).toBe(doc);
        surface.host.innerHTML =
            '<div class="agent-chat-text relative flex-1 min-h-0"><div data-original-transcript>Original transcript</div></div><div data-original-composer class="island-shine"><textarea>Preserved composer draft</textarea><button aria-label="Send message">Send</button></div>';
        const nativeComposer = surface.host.querySelector("[data-original-composer]");
        vi.spyOn(nativeComposer, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 600, 720, 180));
        const position = frames[0];
        await act(async () => position(0));
        for (const update of [...frames]) await act(async () => update(0));
        expect(nativeComposer.querySelector('.component-reference-theme [aria-label="Message composer"]')).not.toBeNull();
        expect(nativeComposer.querySelector('[aria-label="Connect apps"]')).not.toBeNull();
        expect(surface.host.querySelector("[data-kronos-bots-stream-active]")).toBeNull();
        await act(async () => surface.send({ prompt: "Hello" }));
        expect(sendToGroupChat).toHaveBeenCalledWith("side", members, "Hello");
        surface.stop();
        expect(stopBotConversation).toHaveBeenCalledWith("side");
        await act(async () =>
            root.render(
                <OSPenNativeConversation
                    editorDocument={doc}
                    id="side"
                    room={{ ...room, log: [{ from: { kind: "member", name: "planner" }, text: "A reply", at: 123 }] }}
                    members={members}
                />
            )
        );
        await act(async () => position(0));
        expect(view.__kronosChatSurfaces.get("side").messages[0].text).toBe("A reply");
        expect(surface.host.querySelector("[data-kronos-bot-stream]").textContent).toContain("A reply");
        expect(surface.host.querySelector("[data-original-composer]")).toBe(nativeComposer);
        expect(nativeComposer.querySelector("textarea").value).toBe("Preserved composer draft");
        expect(surface.host.querySelector(".ui-crs__composer")).toBeNull();
        await act(async () =>
            root.render(
                <OSPenNativeConversation
                    editorDocument={doc}
                    id="side"
                    room={{
                        ...room,
                        kind: "group",
                        members: ["planner", "reviewer"],
                        log: [
                            { from: { kind: "member", name: "planner" }, text: "First reply", at: 124 },
                            { from: { kind: "member", name: "reviewer" }, text: "Second reply", at: 125 },
                        ],
                    }}
                    members={[...members, { name: "reviewer", title: "Reviewer" }]}
                />
            )
        );
        await act(async () => position(1));
        const reply = surface.host.querySelector<HTMLButtonElement>('[aria-label="Reply to Reviewer"]');
        expect(reply).not.toBeNull();
        await act(async () => reply.click());
        expect(host.textContent).toContain("Replying to Reviewer");
        expect(nativeComposer.querySelector("textarea").value).toBe("@reviewer Preserved composer draft");
        await act(async () => surface.send({ prompt: "Check this specifically" }));
        expect(sendToGroupChat).toHaveBeenLastCalledWith(
            "side",
            [{ name: "reviewer", title: "Reviewer" }],
            "Check this specifically"
        );
        await act(async () => surface.send({ prompt: "Everyone again" }));
        expect(sendToGroupChat).toHaveBeenLastCalledWith(
            "side",
            [...members, { name: "reviewer", title: "Reviewer" }],
            "Everyone again"
        );
        const transcript = view.__kronosChatSurfaces.get("side").messages;
        expect(transcript).toHaveLength(1);
        expect(transcript[0].text).toContain("First reply");
        expect(transcript[0].text).toContain("**Reviewer**");
        expect(transcript[0].text).toContain("Second reply");

        await act(async () => root.unmount());
        expect(view.__kronosChatSurfaces.size).toBe(0);
        expect(doc.querySelector("[data-kronos-native-conversation]")).toBeNull();
    } finally {
        host.remove();
        frame.remove();
        vi.unstubAllGlobals();
    }
});
