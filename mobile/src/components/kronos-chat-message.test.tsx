import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { KronosChatMessage } from "./kronos-chat-message";

it("copies the message and replies with its full text", async () => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    const onReply = vi.fn();
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    try {
        await act(async () =>
            root.render(
                <KronosChatMessage text={"Review the canvas\nKeep the titles"} role="assistant" onReply={onReply} />
            )
        );
        await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Message actions"]')!.click());
        await act(async () =>
            Array.from(container.querySelectorAll("button"))
                .find((b) => b.textContent === "Copy")!
                .click()
        );
        expect(writeText).toHaveBeenCalledWith("Review the canvas\nKeep the titles");
        await act(async () =>
            Array.from(container.querySelectorAll("button"))
                .find((b) => b.textContent === "Reply")!
                .click()
        );
        expect(onReply).toHaveBeenCalledWith("Review the canvas\nKeep the titles");
        expect(container.querySelector(".message-actions")).toBeNull();
    } finally {
        await act(async () => root.unmount());
        container.remove();
    }
});
