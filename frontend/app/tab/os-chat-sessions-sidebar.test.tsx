// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSChatSessionsSidebar } from "./os-chat-sessions-sidebar";
vi.mock("./os-workspace-apps", () => ({ OSWorkspaceApps: () => <button>Inbox</button> }));
vi.mock("@hermes/plugins/bots/upstream/hermes-bot-mode.js", async () => {
    const { atom } = await import("nanostores");
    return {
        BotAvatar: ({ name }) => <span data-avatar={name} />,
        botConversationRooms: atom({
            team: { title: "Design team", members: ["lead", "designer"] },
            direct: { title: "Research", members: ["research"] },
        }),
    };
});
it("lists saved group and direct bot channels beside chat history and selects them without tabs", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    const nativeRail = document.createElement("div");
    const row = document.createElement("button");
    row.dataset.conversationRow = "";
    row.textContent = "Regular conversation";
    row.dataset.conversationProjectId = "design";
    row.dataset.conversationProjectName = "Design";
    const regular = vi.fn();
    row.onclick = regular;
    nativeRail.append(row);
    const otherRow = document.createElement("button");
    otherRow.dataset.conversationRow = "";
    otherRow.textContent = "Unassigned conversation";
    nativeRail.append(otherRow);
    const tools = document.createElement("nav");
    tools.setAttribute("aria-label", "KronOS tools");
    tools.innerHTML = "<button>Bot mode</button>";
    nativeRail.append(tools);
    const open = vi.fn(),
        close = vi.fn();
    window.addEventListener("kronos:open-bot-channel", open);
    window.addEventListener("kronos:close-bot-channel", close);
    try {
        await act(async () =>
            root.render(
                <OSChatSessionsSidebar
                    nativeRail={nativeRail}
                    compact={false}
                    onCanvas={vi.fn()}
                    onExpand={vi.fn()}
                    footerRef={vi.fn()}
                />
            )
        );
        const channels = container.querySelector('[aria-label="Bot channels"]');
        expect(channels.querySelectorAll("button")).toHaveLength(2);
        const history = container.querySelector('[aria-label="Chat history"]');
        expect([...history.querySelectorAll("section")].map((section) => section.getAttribute("aria-label"))).toEqual([
            "Design", "No project",
        ]);
        const botMode = container.querySelector('button[title="Bot mode"]');
        const inbox = [...container.querySelectorAll("button")].find((button) => button.textContent === "Inbox");
        expect(botMode.compareDocumentPosition(channels) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(channels.compareDocumentPosition(history) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(history.compareDocumentPosition(inbox) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        await act(async () => channels.querySelector<HTMLButtonElement>("button").click());
        expect(open.mock.calls[0][0].detail).toBe("team");
        expect(container.querySelector('[role="tablist"]')).toBeNull();
        await act(async () => container.querySelector<HTMLButtonElement>('[title="Regular conversation"]').click());
        expect(close).toHaveBeenCalledOnce();
        expect(regular).toHaveBeenCalledOnce();
        await act(async () => {
            row.dataset.conversationProjectId = "research";
            row.dataset.conversationProjectName = "Research";
        });
        expect(history.querySelector('[aria-label="Design"]')).toBeNull();
        expect(history.querySelector('[aria-label="Research"]')?.textContent).toContain("Regular conversation");
    } finally {
        await act(async () => root.unmount());
        container.remove();
        window.removeEventListener("kronos:open-bot-channel", open);
        window.removeEventListener("kronos:close-bot-channel", close);
        vi.unstubAllGlobals();
    }
});
