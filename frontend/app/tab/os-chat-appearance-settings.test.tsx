// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ChatAppearanceSettings } from "./os-chat-appearance-settings";
import { ChatAppearanceStorageKey } from "./os-chat-appearance-store";
const readSaved = () => JSON.parse(localStorage.getItem(ChatAppearanceStorageKey));
it("persists section order and visibility, retries failures and restores the complete chat layout", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    localStorage.removeItem(ChatAppearanceStorageKey);
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () => root.render(<ChatAppearanceSettings />));
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Move Chat history up"]').click());
        expect(readSaved().sectionorder).toEqual(["search", "tools", "history", "apps"]);
        await act(async () => host.querySelector<HTMLInputElement>('input[type="checkbox"]').click());
        expect(readSaved().hiddensections).toEqual(["search"]);
        await act(async () => root.render(null));
        await act(async () => root.render(<ChatAppearanceSettings />));
        expect(host.querySelector<HTMLInputElement>('input[type="checkbox"]').checked).toBe(false);
        expect([...host.querySelectorAll("fieldset label")].map((label) => label.textContent)).toEqual([
            "Workspace search",
            "Conversation and tools",
            "Chat history",
            "Workspace apps",
        ]);
        vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
            throw new Error("disk full");
        });
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Move Chat history up"]').click());
        expect(host.querySelector('[role="alert"]').textContent).toContain("Retry");
        await act(async () => host.querySelector<HTMLButtonElement>('[role="alert"] button').click());
        expect(host.querySelector('[role="alert"]')).toBeNull();
        await act(async () =>
            [...host.querySelectorAll("button")].find((button) => button.textContent.includes("Restore chat")).click()
        );
        expect(readSaved().sectionorder).toEqual(["search", "tools", "apps", "history"]);
        expect(readSaved().hiddensections).toEqual([]);
    } finally {
        await act(async () => root.unmount());
        host.remove();
        vi.restoreAllMocks();
        localStorage.removeItem(ChatAppearanceStorageKey);
        vi.unstubAllGlobals();
    }
});
