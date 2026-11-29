// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSChatStartLayout } from "./os-chat-start-layout";

vi.mock("./os-chat-start-page", () => ({
    OSChatStartPage: ({ supportOnly, query }: any) => <div data-start-support={supportOnly}>{query}</div>,
}));

it.each([false, true, "app"])(
    "moves only an empty regular chat and preserves its native composer (reduced motion: %s)",
    async (reduced) => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        const container = document.createElement("div");
        const frame = document.createElement("iframe");
        document.body.append(container, frame);
        const doc = frame.contentDocument;
        const callbacks = new Map<number, FrameRequestCallback>();
        let sequence = 0;
        doc.defaultView.requestAnimationFrame = (callback) => {
            callbacks.set(++sequence, callback);
            return sequence;
        };
        doc.defaultView.cancelAnimationFrame = (id) => callbacks.delete(id);
        doc.defaultView.matchMedia = vi.fn(() => ({ matches: reduced === true }) as any);
        vi.stubGlobal(
            "ResizeObserver",
            class {
                observe() {}
                disconnect() {}
            }
        );
        doc.body.innerHTML =
            "<main data-chat-fullscreen><div data-kronos-opening-empty></div></main><section data-agent-spotlight><div data-kronos-pen-island-bar><textarea>Draft</textarea><div data-kronos-pen-composer-controls></div></div></section>";
        doc.documentElement.setAttribute("data-kronos-full-chat", "");
        if (reduced === "app") doc.documentElement.setAttribute("data-reduced-motion", "true");
        const chat = doc.querySelector<HTMLElement>("main");
        const composer = doc.querySelector<HTMLElement>("[data-kronos-pen-island-bar]");
        const layer = doc.querySelector<HTMLElement>("[data-agent-spotlight]");
        vi.spyOn(chat, "getClientRects").mockReturnValue([new DOMRect(0, 0, 1000, 1000)] as any);
        vi.spyOn(chat, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 1000, 1000));
        vi.spyOn(composer, "getBoundingClientRect").mockReturnValue(new DOMRect(120, 320, 760, 180));
        const cancel = vi.fn();
        layer.animate = vi.fn(() => ({ cancel }) as any);
        const onQuery = vi.fn();
        const root = createRoot(container);
        const flush = async () => {
            await act(async () => {});
            await act(async () => {
                const next = [...callbacks.values()];
                callbacks.clear();
                for (const callback of next) callback(0);
            });
        };
        try {
            await act(async () =>
                root.render(
                    <OSChatStartLayout
                        editorDocument={doc}
                        active
                        query=""
                        onQuery={onQuery}
                        onBrowser={vi.fn()}
                        onChat={vi.fn()}
                        onTool={vi.fn()}
                        onLaunch={vi.fn()}
                        onChanges={vi.fn()}
                        destinations={[]}
                        pending={false}
                    />
                )
            );
            expect(doc.documentElement.hasAttribute("data-kronos-chat-start-layout")).toBe(true);
            expect(doc.querySelector("[data-start-support]")).not.toBeNull();
            expect(doc.querySelector("textarea").value).toBe("Draft");
            await act(async () =>
                doc.querySelector("textarea").dispatchEvent(new doc.defaultView.Event("input", { bubbles: true }))
            );
            expect(onQuery).toHaveBeenCalledWith("Draft");
            for (let switchCount = 0; switchCount < 3; switchCount++) {
                await act(async () => {
                    doc.documentElement.removeAttribute("data-kronos-full-chat");
                });
                await flush();
                expect(layer.animate).not.toHaveBeenCalled();
                expect(layer.hasAttribute("data-kronos-start-composer")).toBe(false);
                expect(doc.querySelector("[data-start-support]")).toBeNull();
                await act(async () => chat.removeAttribute("data-chat-fullscreen"));
                await flush();
                await act(async () => doc.documentElement.setAttribute("data-kronos-full-chat", ""));
                await flush();
                expect(doc.querySelector("[data-start-support]")).toBeNull();
                expect(layer.animate).not.toHaveBeenCalled();
                await act(async () => chat.setAttribute("data-chat-fullscreen", ""));
                await flush();
                expect(doc.querySelector("[data-start-support]")).not.toBeNull();
                expect(doc.querySelector("textarea").value).toBe("Draft");
            }
            await act(async () => {
                doc.querySelector("[data-kronos-opening-empty]").remove();
                const message = doc.createElement("div");
                message.setAttribute("data-kronos-chat-message", "user");
                chat.append(message);
            });
            await flush();
            expect(doc.querySelector("[data-start-support]")).toBeNull();
            expect(doc.documentElement.hasAttribute("data-kronos-chat-start-layout")).toBe(false);
            expect(layer.animate).toHaveBeenCalledTimes(reduced ? 0 : 1);
            expect(doc.querySelector("[data-kronos-pen-island-bar]")).toBe(composer);
            await act(async () => {
                chat.innerHTML = "<div data-kronos-opening-empty></div>";
                doc.documentElement.setAttribute("data-kronos-bots-chat-active", "");
            });
            await flush();
            expect(doc.querySelector("[data-start-support]")).toBeNull();
            expect(layer.hasAttribute("data-kronos-start-composer")).toBe(false);
            await act(async () => doc.documentElement.removeAttribute("data-kronos-bots-chat-active"));
            await flush();
            expect(doc.querySelector("[data-start-support]")).not.toBeNull();
            if (!reduced) expect(cancel).toHaveBeenCalled();
            await act(async () => {
                const bot = doc.createElement("section");
                bot.dataset.kronosNativeConversation = "bot";
                doc.body.append(bot);
            });
            await flush();
            expect(doc.querySelector("[data-start-support]")).toBeNull();
        } finally {
            await act(async () => root.unmount());
            expect(layer.hasAttribute("data-kronos-start-composer")).toBe(false);
            container.remove();
            frame.remove();
            vi.unstubAllGlobals();
        }
    }
);
