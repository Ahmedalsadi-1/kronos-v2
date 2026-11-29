// @vitest-environment jsdom
import { publishAgentActivity } from "@/types/agent-activity";
import { expect, it, vi } from "vitest";
import { mountPenAgentCursors } from "./os-pen-agent-cursors";
it("replaces the native Pen paint path, uses real positions and activity, hides spatial activity in full chat, and restores native rendering", () => {
    const nativePaint = vi.fn();
    const entry = {
        motion: { targetX: 50, targetY: 60, opacity: () => 1 },
        glyph: 0,
        view: { container: { render: nativePaint } },
    };
    const nativeRender = function () {
        entry.view.container.render();
    };
    const manager = {
        cursors: new Map([["conversation", entry]]),
        render: nativeRender,
        createView: vi.fn(),
        getViewParams: () => ({ label: "Designer" }),
        isAgentRunning: () => true,
    };
    const scene = {
        agentCursors: manager,
        camera: { toScreen: (x: number, y: number) => ({ x, y }) },
        containerBounds: { x: 10, y: 20 },
        currentTime: 0,
        config: { data: { agentCursorSize: "small" } },
        chatManager: { conversations: new Map(), getAgentProfile: () => ({ name: "Designer" }) },
        requestFrame: vi.fn(),
    };
    const composer = document.createElement("div");
    composer.setAttribute("data-kronos-pen-composer-controls", "conversation");
    document.body.append(composer);
    const dispose = mountPenAgentCursors(scene, document, () => "session");
    try {
        manager.render();
        expect(nativePaint).not.toHaveBeenCalled();
        expect(document.querySelector<HTMLElement>(".kronos-reference-cursor").style.transform).toBe(
            "translate3d(60px, 80px, 0)"
        );
        publishAgentActivity({
            source: "hermes",
            surface: "panel",
            action: "drag",
            phase: "running",
            sessionid: "session",
            detail: "Dragging the selected frame",
        });
        expect(document.querySelector(".kronos-reference-doing").textContent).toContain("Dragging the selected frame");
        document.documentElement.setAttribute("data-kronos-full-chat", "true");
        manager.render();
        expect(document.querySelector(".kronos-reference-cursor")).toBeNull();
        document.documentElement.removeAttribute("data-kronos-full-chat");
        manager.render();
        const flag = document.querySelector<HTMLButtonElement>(".kronos-reference-flag");
        flag.click();
        expect(document.querySelector('[role="dialog"]').textContent).toContain("Dragging the selected frame");
    } finally {
        dispose();
        composer.remove();
        document.documentElement.removeAttribute("data-kronos-full-chat");
    }
    expect(manager.render).toBe(nativeRender);
    expect(entry.view.container.render).toBe(nativePaint);
    expect(document.querySelector("[data-kronos-native-agent-cursors]")).toBeNull();
});
