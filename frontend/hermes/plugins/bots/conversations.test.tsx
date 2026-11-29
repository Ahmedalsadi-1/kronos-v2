// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { BotConversations } from "./conversations";

vi.mock("./upstream/hermes-bot-mode.js", async () => {
    const { atom } = await import("nanostores");
    return {
        BotsPane: () => <div data-bot-management="" />,
        botConversationRooms: atom({
            team: { title: "Launch", members: ["planner", "review"], kind: "group", log: [], running: false },
            private: { title: "Private planning", members: ["planner"], kind: "side", log: [], running: false },
        }),
        listBotRoster: vi.fn(async () => [
            { id: "planner", title: "Planner", handle: "planner" },
            { id: "review", title: "Reviewer", handle: "review" },
        ]),
        configureBotConversation: vi.fn(),
        invalidateBotConversationSessions: vi.fn(),
        createBotConversation: vi.fn(() => "new-room"),
    };
});

it("opens saved bot channels on demand without restoring tabs or another composer", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const renderConversation = vi.fn((id: string) => <div data-native-chat={id} />);
    const onOpen = vi.fn();
    try {
        await act(async () =>
            root.render(<BotConversations onClose={vi.fn()} onOpen={onOpen} renderConversation={renderConversation} />)
        );
        expect(host.querySelector("[data-native-chat]")).toBeNull();
        expect(host.querySelector('[role="tablist"]')).toBeNull();
        await act(async () => window.dispatchEvent(new CustomEvent("kronos:open-bot-channel", { detail: "team" })));
        expect(host.querySelector('[data-native-chat="team"]')).not.toBeNull();
        expect(host.querySelector("textarea")).toBeNull();
        await act(async () => window.dispatchEvent(new CustomEvent("kronos:open-bot-channel", { detail: "private" })));
        expect(host.querySelector('[data-native-chat="private"]')).not.toBeNull();
        expect(renderConversation).toHaveBeenLastCalledWith(
            "private",
            expect.objectContaining({ kind: "side" }),
            [{ name: "planner", title: "Planner" }],
            expect.any(Function)
        );
        expect(onOpen).toHaveBeenCalledTimes(2);
        expect(host.querySelector('[aria-label="Side chat media panel"]')).toBeNull();
        expect(host.querySelector("header")).toBeNull();
        await act(async () => window.dispatchEvent(new Event("kronos:manage-bots")));
        expect(document.querySelector('[role="dialog"][aria-label="Manage bots"]')).not.toBeNull();
        expect(document.querySelector(".kronos-bot-popup")).not.toBeNull();
        expect(host.querySelector('[data-native-chat="private"]')).not.toBeNull();
        await act(async () => document.querySelector<HTMLButtonElement>('[aria-label="Close bot dialog"]').click());
        await act(async () => window.dispatchEvent(new Event("kronos:manage-bots")));
        const group = [...document.querySelectorAll<HTMLButtonElement>("button")].find(
            (button) => button.textContent === "Groupchat ↗"
        );
        await act(async () => group.click());
        expect(document.querySelector('[role="dialog"][aria-label="Create group chat"]')).not.toBeNull();
    } finally {
        await act(async () => root.unmount());
        host.remove();
        vi.unstubAllGlobals();
    }
});
