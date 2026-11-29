// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { installSelectorToolbarChrome, SelectorToolbarStyles } from "./selector-toolbar-chrome";

it("keeps the selector on all four app borders, including after resize, and preserves button clicks", () => {
    const host = document.createElement("div");
    host.dataset.reactGrab = "";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<div data-react-grab-toolbar><div data-react-grab-toolbar-panel><div><div><div><button>Copy</button></div></div></div></div></div>`;
    document.body.append(host);
    const toolbar = shadow.querySelector<HTMLElement>("[data-react-grab-toolbar]");
    toolbar.getBoundingClientRect = () => ({ left: 100, top: 16, width: 180, height: 32 }) as DOMRect;
    const cleanup = installSelectorToolbarChrome(SelectorToolbarStyles);
    const grip = shadow.querySelector<HTMLElement>("[data-kronterm-canvas-drag]");
    grip.setPointerCapture = vi.fn();
    grip.hasPointerCapture = vi.fn(() => true);
    grip.releasePointerCapture = vi.fn();
    const pointer = (target: EventTarget, type: string, x: number, y: number, id = 1) => {
        const event = new Event(type, { bubbles: true, composed: true, cancelable: true });
        Object.assign(event, {
            clientX: x,
            clientY: y,
            pointerId: id,
            button: 0,
            buttons: type === "pointerup" ? 0 : 1,
        });
        target.dispatchEvent(event);
    };
    try {
        pointer(grip, "pointerdown", 120, 30);
        pointer(window, "pointermove", 420, 330, 2);
        expect(toolbar.hasAttribute("data-kronterm-selector-floating")).toBe(false);
        pointer(window, "pointermove", 420, 330);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe("400px");
        expect(toolbar.style.getPropertyValue("--kronterm-selector-y")).toBe("8px");
        pointer(window, "pointermove", 9999, 9999);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe(`${innerWidth - 188}px`);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-y")).toBe(`${innerHeight - 40}px`);
        pointer(window, "pointerup", 9999, 9999);
        expect(grip.releasePointerCapture).toHaveBeenCalledWith(1);
        pointer(window, "pointermove", 0, 0);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-y")).toBe(`${innerHeight - 40}px`);
        const copy = shadow.querySelector("button");
        copy.setPointerCapture = vi.fn();
        copy.hasPointerCapture = vi.fn(() => true);
        copy.releasePointerCapture = vi.fn();
        const action = vi.fn();
        copy.addEventListener("click", action);
        pointer(copy, "pointerdown", 200, 200);
        pointer(window, "pointerup", 200, 200);
        copy.click();
        expect(action).toHaveBeenCalledOnce();
        expect(grip.setPointerCapture).toHaveBeenCalledTimes(1);
        pointer(copy, "pointerdown", 200, 200);
        pointer(window, "pointermove", 400, 450);
        pointer(window, "pointerup", 400, 450);
        expect(copy.setPointerCapture).toHaveBeenCalledTimes(2);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe("300px");
        expect(toolbar.style.getPropertyValue("--kronterm-selector-y")).toBe("8px");
        copy.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, detail: 1 }));
        expect(action).toHaveBeenCalledOnce();
        copy.click();
        expect(action).toHaveBeenCalledTimes(2);
        pointer(copy, "pointerdown", 400, 450);
        pointer(window, "pointermove", 401, 451);
        pointer(window, "pointerup", 401, 451);
        copy.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, detail: 1 }));
        expect(action).toHaveBeenCalledTimes(3);
        for (const [edge, x, y, expectedX, expectedY] of [
            ["left", 28, 314, 8, 300],
            ["right", 920, 314, innerWidth - 188, 300],
            ["bottom", 420, 714, 400, innerHeight - 40],
            ["top", 420, 34, 400, 8],
        ] as const) {
            pointer(grip, "pointerdown", 120, 30);
            pointer(window, "pointermove", x, y);
            expect(toolbar.dataset.krontermSelectorDock).toBe(edge);
            expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe(`${expectedX}px`);
            expect(toolbar.style.getPropertyValue("--kronterm-selector-y")).toBe(`${expectedY}px`);
            pointer(window, "pointerup", x, y);
        }
        toolbar.getBoundingClientRect = () => ({ width: innerWidth - 30, height: innerHeight - 30 }) as DOMRect;
        window.dispatchEvent(new Event("resize"));
        expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe("22px");
        expect(toolbar.style.getPropertyValue("--kronterm-selector-y")).toBe("8px");
    } finally {
        cleanup();
        expect(toolbar.hasAttribute("data-kronterm-selector-floating")).toBe(false);
        host.remove();
    }
});

it("installs when serialized into a browser guest without module helpers", () => {
    const host = document.createElement("div");
    host.dataset.reactGrab = "";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<div data-react-grab-toolbar><div data-react-grab-toolbar-panel><div><div><div></div></div></div></div></div>`;
    document.body.append(host);
    const install = new Function(`return (${installSelectorToolbarChrome.toString()})`)();
    let cleanup: () => void;
    try {
        cleanup = install(SelectorToolbarStyles);
        expect(shadow.querySelector("[data-kronterm-canvas-drag]")).not.toBeNull();
    } finally {
        cleanup?.();
        host.remove();
    }
});

it("keeps dragging when the original icon loses capture or is replaced", () => {
    const host = document.createElement("div");
    host.dataset.reactGrab = "";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `<div data-react-grab-toolbar><div data-react-grab-toolbar-panel><div><div><div><button><span>Copy</span></button></div></div></div></div></div>`;
    document.body.append(host);
    const toolbar = shadow.querySelector<HTMLElement>("[data-react-grab-toolbar]");
    toolbar.getBoundingClientRect = () => ({ left: 100, top: 16, width: 180, height: 32 }) as DOMRect;
    const cleanup = installSelectorToolbarChrome(SelectorToolbarStyles);
    const icon = shadow.querySelector("span");
    icon.setPointerCapture = vi.fn();
    icon.hasPointerCapture = vi.fn(() => false);
    const pointer = (target: EventTarget, type: string, x: number, y: number, buttons = 1) => {
        const event = new Event(type, { bubbles: true, composed: true, cancelable: true });
        Object.assign(event, { clientX: x, clientY: y, pointerId: 1, button: 0, buttons });
        target.dispatchEvent(event);
    };
    try {
        pointer(icon, "pointerdown", 120, 30);
        pointer(window, "pointermove", 220, 130);
        expect(document.querySelector("[data-kronterm-selector-drag-surface]")).not.toBeNull();
        pointer(icon, "lostpointercapture", 220, 130);
        icon.replaceWith(document.createElement("span"));
        pointer(window, "pointermove", 420, 330);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe("400px");
        expect(toolbar.style.getPropertyValue("--kronterm-selector-y")).toBe("8px");
        pointer(window, "lostpointercapture", 420, 330);
        pointer(window, "pointermove", 520, 430);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe("500px");
        pointer(window, "pointerup", 420, 330, 0);
        expect(document.querySelector("[data-kronterm-selector-drag-surface]")).toBeNull();
        pointer(window, "pointermove", 620, 530, 0);
        expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe("500px");
        const button = shadow.querySelector("button");
        button.setPointerCapture = vi.fn();
        button.hasPointerCapture = vi.fn(() => false);
        for (const reason of ["pointercancel", "blur", "released"]) {
            pointer(button, "pointerdown", 120, 30);
            pointer(window, "pointermove", 220, 130);
            expect(document.querySelector("[data-kronterm-selector-drag-surface]")).not.toBeNull();
            if (reason === "blur") {
                window.dispatchEvent(new Event("blur"));
            } else {
                pointer(window, reason === "released" ? "pointermove" : reason, 220, 130, 0);
            }
            expect(document.querySelector("[data-kronterm-selector-drag-surface]")).toBeNull();
            pointer(window, "pointermove", 620, 530);
            expect(toolbar.style.getPropertyValue("--kronterm-selector-x")).toBe("200px");
        }
    } finally {
        cleanup();
        host.remove();
    }
});
