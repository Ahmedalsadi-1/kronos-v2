// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { useEditorWindowFrame } from "./os-window-frame";

const frame = vi.hoisted(() => ({
    enabled: true,
    opacity: 85,
    inset: 9,
    transparency: true,
    reducedTransparency: false,
    style: { "--kronos-frame-solid": "#464646", "--kronos-frame-inset": "9px" },
}));
vi.mock("./os-window-frame-settings", () => ({ useWindowFrame: () => frame }));

it("updates frame material without replacing canvas controls and removes its additions when disabled", async () => {
    const host = document.createElement("div");
    const iframe = document.createElement("iframe");
    document.body.append(host, iframe);
    const doc = iframe.contentDocument;
    doc.body.innerHTML =
        '<main><header><div data-titlebar-left>File</div><div data-titlebar-right>Account</div></header><canvas></canvas><div class="zoom-controls"><button>Zoom</button></div></main>';
    const canvas = doc.querySelector("canvas");
    const zoom = doc.querySelector(".zoom-controls button");
    const click = vi.fn();
    zoom.addEventListener("click", click);
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            disconnect() {}
        }
    );
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const root = createRoot(host);
    function Harness() {
        useEditorWindowFrame(doc);
        return null;
    }
    try {
        await act(async () => root.render(<Harness />));
        expect(doc.querySelectorAll("[data-kronos-frame-shell]")).toHaveLength(1);
        frame.inset = 16;
        await act(async () => root.render(<Harness />));
        expect(doc.querySelector("canvas")).toBe(canvas);
        (zoom as HTMLButtonElement).click();
        expect(click).toHaveBeenCalledOnce();
        frame.enabled = false;
        await act(async () => root.render(<Harness />));
        expect(doc.querySelector("[data-kronos-frame-shell]")).toBeNull();
        expect(doc.documentElement.hasAttribute("data-kronos-frame")).toBe(false);
        expect(doc.querySelector("canvas")).toBe(canvas);
        expect(doc.querySelector(".zoom-controls button")).toBe(zoom);
        expect(doc.documentElement.style.getPropertyValue("--kronos-frame-inset")).toBe("");
    } finally {
        await act(async () => root.unmount());
        host.remove();
        iframe.remove();
        vi.unstubAllGlobals();
        frame.enabled = true;
        frame.inset = 9;
    }
});
