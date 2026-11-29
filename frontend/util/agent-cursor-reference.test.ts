// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { mountReferenceCursor } from "./agent-cursor-reference";
it("shows latest reported activity on click, updates it, supports drag feedback, and closes with Escape", () => {
    vi.useFakeTimers();
    const host = document.createElement("div");
    document.body.append(host);
    const cursor = mountReferenceCursor(host, "data:font/woff2;base64,");
    try {
        cursor.update({ x: 20, y: 30 }, "Designer · Moving the header", false, false, {
            action: "drag",
            dragging: true,
        });
        const root = host.querySelector<HTMLElement>(".kronos-reference-cursor");
        expect(root.hasAttribute("data-drag")).toBe(true);
        expect(root.hasAttribute("data-press")).toBe(true);
        const button = host.querySelector<HTMLButtonElement>(".kronos-reference-flag");
        button.click();
        const panel = host.querySelector<HTMLElement>('[role="dialog"]');
        expect(panel.hidden).toBe(false);
        expect(panel.textContent).toContain("Moving the header");
        cursor.update({ x: 40, y: 50 }, "Designer · Setting typography", false, false, {
            description: "Updating the selected heading font",
        });
        expect(panel.textContent).toContain("Updating the selected heading font");
        expect(root.hasAttribute("data-drag")).toBe(false);
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        expect(panel.hidden).toBe(true);
        expect(button.getAttribute("aria-expanded")).toBe("false");
        cursor.update({ x: 80, y: 90 }, "Designer · Editing", true, false, { action: "type" });
        expect(root.hasAttribute("data-typing")).toBe(true);
        expect(root.style.transition).toBe("");
        cursor.clear();
        expect(root.hidden).toBe(false);
        expect(root.style.opacity).toBe("0");
        vi.advanceTimersByTime(260);
        expect(root.hidden).toBe(true);
    } finally {
        cursor.destroy();
        host.remove();
        vi.useRealTimers();
    }
});
