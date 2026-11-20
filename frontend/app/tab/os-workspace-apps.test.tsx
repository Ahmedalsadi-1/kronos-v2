// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { OSWorkspaceApps } from "./os-workspace-apps";

it("groups apps in the KronOS sidebar and opens the selected management and planning apps as popups", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const host = document.createElement("div");
    const root = createRoot(host);
    const open = vi.fn();
    try {
        await act(async () => root.render(<OSWorkspaceApps onOpen={open} />));
        expect([...host.querySelectorAll("h3")].map((item) => item.textContent)).toEqual([
            "Inbox",
            "Work",
            "Files",
            "Planning",
            "Automation",
            "KronFlow",
            "Access",
        ]);
        expect(host.textContent).not.toMatch(/Conversations|Skills|Capabilities|More apps/);
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Tasks"]').click());
        expect(open).toHaveBeenLastCalledWith("tasks", "popup");
        for (const title of ["Calendar", "Routines", "Mentions"]) {
            await act(async () => host.querySelector<HTMLButtonElement>(`[aria-label="${title}"]`).click());
            expect(open).toHaveBeenLastCalledWith(title.toLowerCase(), "popup");
        }
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Library"]').click());
        expect(open).toHaveBeenLastCalledWith("files", "popup");
        await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Documents"]').click());
        expect(open).toHaveBeenLastCalledWith("documents", "widget");
        const sharing = [...host.querySelectorAll<HTMLButtonElement>("button")].find(
            (button) => button.getAttribute("aria-label") === "Sharing & team access"
        );
        await act(async () => sharing.click());
        expect(open).toHaveBeenLastCalledWith("sharing", "popup");
        await act(async () => root.render(<OSWorkspaceApps compact onOpen={open} />));
        expect(host.querySelector("nav").hasAttribute("data-compact")).toBe(true);
        expect(host.querySelectorAll("button[aria-label]")).toHaveLength(17);
        expect(
            [...host.querySelectorAll("button")].some(
                (button) => button.getAttribute("aria-label") === "Logins & passwords"
            )
        ).toBe(true);
    } finally {
        await act(async () => root.unmount());
    }
});
