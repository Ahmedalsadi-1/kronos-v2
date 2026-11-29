// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { BotWorkspaceDialog } from "./workspace-dialog";
const Api = vi.hoisted(() => ({ save: vi.fn(async () => ({})), invalidate: vi.fn() }));
vi.mock("./upstream/hermes-bot-mode.js", () => ({ invalidateBotConversationSessions: Api.invalidate }));
vi.mock("./workspace-settings", () => ({
    botToolKey: (tool) => `${tool.mcp ? "mcp" : "native"}:${tool.name}`,
    BotSettingsSaveError: class extends Error {},
    loadBotSettings: async (name) => ({
        name,
        soul: "Instructions",
        role: "Member",
        tools: [
            { name: "browser", enabled: true },
            { name: "design", enabled: false },
        ],
    }),
    saveBotSettings: Api.save,
    toolCategory: (tool) => (tool.name === "browser" ? "Widgets" : "Design"),
    generateBotInstructions: async () => "Generated",
    botWorkspaceRequest: vi.fn(),
}));
it("edits real bot settings, uses compact category tabs, and opens selected group or direct chat", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    const chat = vi.fn();
    const button = (name: string) =>
        [...document.querySelectorAll<HTMLButtonElement>("button")].find(
            (item) => item.getAttribute("aria-label") === name || item.textContent === name
        );
    try {
        await act(async () =>
            root.render(
                <BotWorkspaceDialog
                    bots={[
                        { id: "research", title: "Research" },
                        { id: "design", title: "Design" },
                    ]}
                    onClose={vi.fn()}
                    onChat={chat}
                    onReload={async () => {}}
                    onInstructions={vi.fn()}
                />
            )
        );
        await act(async () => button("Edit Research").click());
        await act(async () => button("Edit name").click());
        const nameInput = document.querySelector<HTMLInputElement>('input[maxlength="80"]');
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(nameInput, "Research Lead");
            nameInput.dispatchEvent(new Event("input", { bubbles: true }));
        });
        expect(document.querySelector("h2").textContent).toBe("Edit Research Lead");
        await act(async () => button("Done").click());
        await act(async () => button("Tools").click());
        expect(document.querySelector('[role="tabpanel"][aria-label="Widgets"]')).not.toBeNull();
        expect(document.querySelectorAll('input[type="checkbox"]').length).toBe(1);
        await act(async () => button("Design ").click());
        await act(async () => document.querySelector<HTMLInputElement>('input[type="checkbox"]').click());
        await act(async () => button("Save changes").click());
        expect(Api.save).toHaveBeenCalledWith(
            expect.objectContaining({
                name: "research",
                title: "Research Lead",
                tools: expect.arrayContaining([expect.objectContaining({ name: "design", enabled: true })]),
            }),
            expect.anything()
        );
        expect(Api.invalidate).toHaveBeenCalledWith("research");
        await act(async () => button("Groupchat ↗").click());
        await act(async () => button("Open groupchat").click());
        expect(chat).toHaveBeenCalledWith(
            [
                { id: "research", title: "Research" },
                { id: "design", title: "Design" },
            ],
            "Research, Design",
            ""
        );
        await act(async () => button("← Back").click());
        await act(async () => button("Chat with Design").click());
        expect(chat).toHaveBeenLastCalledWith([{ id: "design", title: "Design" }], "Design", "");
    } finally {
        await act(async () => root.unmount());
        host.remove();
        vi.unstubAllGlobals();
    }
});
