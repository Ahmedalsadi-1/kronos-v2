// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { ChromeRevealEvent, revealChromeFromClick, type ChromeReveal } from "./os-chrome-reveal";

it("maps an embedded button's click through both frames into workspace coordinates", () => {
    const workspace = document.createElement("div");
    workspace.className = "os-mode-root";
    const outer = document.createElement("iframe");
    workspace.append(outer);
    document.body.append(workspace);
    const inner = outer.contentDocument.createElement("iframe");
    outer.contentDocument.body.append(inner);
    const button = inner.contentDocument.createElement("button");
    inner.contentDocument.body.append(button);
    vi.spyOn(outer, "getBoundingClientRect").mockReturnValue({
        left: 100,
        top: 50,
        width: 800,
        height: 600,
    } as DOMRect);
    vi.spyOn(inner, "getBoundingClientRect").mockReturnValue({ left: 30, top: 20, width: 400, height: 300 } as DOMRect);
    vi.spyOn(outer, "offsetWidth", "get").mockReturnValue(400);
    vi.spyOn(outer, "offsetHeight", "get").mockReturnValue(300);
    let detail: ChromeReveal;
    const receive = (event: CustomEvent<ChromeReveal>) => {
        detail = event.detail;
    };
    window.addEventListener(ChromeRevealEvent, receive);
    try {
        revealChromeFromClick(button, 10, 15, true);
        expect(detail).toMatchObject({ x: 180, y: 120, purple: true, workspace });
    } finally {
        window.removeEventListener(ChromeRevealEvent, receive);
        workspace.remove();
        vi.restoreAllMocks();
    }
});
