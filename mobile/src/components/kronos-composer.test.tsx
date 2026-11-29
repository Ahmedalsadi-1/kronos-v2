import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KronosComposer } from "./kronos-composer";

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
});
const render = (scope: string, submitting = false, submit = async () => true) =>
    root.render(
        <KronosComposer
            scope={scope}
            submitting={submitting}
            draft="Review this"
            onDraft={vi.fn()}
            onSubmit={submit}
            onStop={vi.fn()}
        />
    );
const attach = async () => {
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(["private context"], "notes.md", { type: "text/plain" });
    Object.defineProperty(file, "text", { value: async () => "private context" });
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    await act(async () => {
        input.dispatchEvent(new Event("change", { bubbles: true }));
    });
};

describe("conversation attachment isolation", () => {
    it("does not resurrect submitted files in the next new conversation", async () => {
        let finish!: (accepted: boolean) => void;
        const pending = new Promise<boolean>((resolve) => {
            finish = resolve;
        });
        await act(async () => render("host:", false, () => pending));
        await attach();
        await act(async () => {
            container.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        });
        await act(async () => render("host:created", true, () => pending));
        await act(async () => {
            finish(true);
            await pending;
        });
        await act(async () => render("host:"));
        expect(container.querySelector(".kronos-attachments")).toBeNull();
    });
    it("keeps each chat's attachments separate and restores them on return", async () => {
        await act(async () => render("host:chat-a"));
        await attach();
        expect(container.querySelector(".kronos-attachments")?.textContent).toContain("notes.md");
        await act(async () => render("host:chat-b"));
        expect(container.querySelector(".kronos-attachments")).toBeNull();
        await act(async () => render("host:chat-a"));
        expect(container.querySelector(".kronos-attachments")?.textContent).toContain("notes.md");
    });
    it("keeps a first message's attachments through the draft-to-created-session transition", async () => {
        await act(async () => render("host:"));
        await attach();
        await act(async () => render("host:created-chat", true));
        expect(container.querySelector(".kronos-attachments")?.textContent).toContain("notes.md");
    });
    it("does not transfer attachments to another computer during submission", async () => {
        await act(async () => render("host-a:"));
        await attach();
        await act(async () => render("host-b:chat", true));
        expect(container.querySelector(".kronos-attachments")).toBeNull();
    });
});
