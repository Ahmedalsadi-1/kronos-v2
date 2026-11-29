// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { TerminalAgentCaret } from "./terminal-agent-caret";
const activity = vi.hoisted(() => ({ waterflowActive: true, cursorLabel: "KronOS Agent · run command" }));
vi.mock("@/app/view/use-agent-overlays", () => ({ useAgentOverlays: () => activity }));
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
it("anchors terminal activity to the real buffer caret and hides it outside the viewport", () => {
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            disconnect() {}
        }
    );
    const host = document.createElement("div");
    const screen = document.createElement("div");
    screen.className = "xterm-screen";
    const element = document.createElement("div");
    element.append(screen);
    screen.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 400 }) as DOMRect;
    host.getBoundingClientRect = screen.getBoundingClientRect;
    const buffer = { baseY: 0, cursorY: 2, cursorX: 10, viewportY: 0 };
    let onRender: () => void;
    const dispose = vi.fn();
    const subscribe = () => ({ dispose });
    const terminal = {
        element,
        cols: 80,
        rows: 20,
        buffer: { active: buffer },
        onCursorMove: subscribe,
        onRender: (callback: () => void) => {
            onRender = callback;
            return { dispose };
        },
        onScroll: subscribe,
        onResize: subscribe,
    };
    const root = createRoot(host);
    try {
        act(() => root.render(<TerminalAgentCaret blockId="terminal" termWrap={{ terminal } as any} />));
        expect(host.textContent).toContain("run command");
        expect(host.querySelector("span")?.style.left).toBe("100px");
        act(() => {
            buffer.viewportY = 10;
            onRender();
        });
        expect(host.querySelector("span")).toBeNull();
    } finally {
        act(() => root.unmount());
        vi.unstubAllGlobals();
    }
    expect(dispose).toHaveBeenCalledTimes(4);
});
