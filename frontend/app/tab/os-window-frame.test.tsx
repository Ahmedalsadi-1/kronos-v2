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
vi.mock("./os-window-frame.css?inline", async () => {
    const { readFileSync } = await import("node:fs");
    return { default: readFileSync("frontend/app/tab/os-window-frame.css", "utf8") };
});

it("updates frame material without replacing canvas controls and removes its additions when disabled", async () => {
    const host = document.createElement("div");
    const iframe = document.createElement("iframe");
    document.body.append(host, iframe);
    const doc = iframe.contentDocument;
    doc.body.innerHTML =
        '<main><header><div data-titlebar-left><span data-kronos-sidebar-toggle><button>Logo</button></span></div><div data-titlebar-right>Account</div></header><aside data-pencil-allow-canvas-clipboard style="width:var(--left-panel-width)"><div data-left-sidebar>Layers</div><div class="tools-panel"><button aria-label="Sidebar">Chat</button><button aria-label="Rectangle">Rectangle</button></div></aside><canvas></canvas><div class="zoom-controls"><button>Zoom</button></div></main>';
    Object.defineProperty(doc.documentElement, "clientWidth", { configurable: true, value: 1200 });
    Object.defineProperty(doc.documentElement, "clientHeight", { configurable: true, value: 800 });
    vi.spyOn(doc.querySelector("[data-titlebar-left]"), "getBoundingClientRect").mockReturnValue({
        right: 36,
    } as DOMRect);
    vi.spyOn(doc.querySelector("[data-titlebar-right]"), "getBoundingClientRect").mockReturnValue({
        left: 950,
    } as DOMRect);
    const logoBounds = vi.spyOn(doc.querySelector("[data-kronos-sidebar-toggle] button"), "getBoundingClientRect")
        .mockReturnValue({ right: 164 } as DOMRect);
    const tabs = doc.createElement("div");
    tabs.className = "sidebar-tab-switcher";
    doc.querySelector("[data-left-sidebar]").prepend(tabs);
    vi.spyOn(tabs.parentElement, "getBoundingClientRect").mockReturnValue({ top: 58, left: 10 } as DOMRect);
    const tabsBounds = vi.spyOn(tabs, "getBoundingClientRect").mockReturnValue({ right: 391 } as DOMRect);
    vi.spyOn(tabs, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    const canvas = doc.querySelector("canvas");
    const zoom = doc.querySelector(".zoom-controls button");
    const sessions = doc.createElement("aside");
    sessions.dataset.kronosHistoryDocked = "";
    sessions.innerHTML = '<div><nav aria-label="KronOS tools"><button>Capabilities</button></nav></div>';
    doc.body.append(sessions);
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
        expect(
            [...doc.head.querySelectorAll("style")].some((style) =>
                style.textContent.includes("[data-kronos-chat-frame]")
            )
        ).toBe(true);
        expect(doc.documentElement.hasAttribute("data-kronos-frame")).toBe(true);
        const computed = (selector: string) => doc.defaultView.getComputedStyle(doc.querySelector(selector));
        expect(computed("[data-pencil-allow-canvas-clipboard]").display).not.toBe("none");
        expect(computed("[data-left-sidebar]").display).not.toBe("none");
        expect(computed('[aria-label="Sidebar"]').display).not.toBe("none");
        expect(computed('[aria-label="Rectangle"]').display).not.toBe("none");
        expect(doc.documentElement.hasAttribute("data-kronos-chat-frame")).toBe(false);
        expect(doc.documentElement.style.getPropertyValue("--kronos-canvas-tabs-offset")).toBe("58px");
        expect(doc.documentElement.style.getPropertyValue("--kronos-canvas-tools-start")).toBe("166px");
        const expandedPath = doc.querySelector("[data-kronos-frame-shell] path").getAttribute("d");
        const refreshFrame = async () => {
            await act(async () => {
                await new Promise((resolve) => doc.defaultView.requestAnimationFrame(resolve));
            });
        };
        logoBounds.mockReturnValue({ right: 204 } as DOMRect);
        tabsBounds.mockReturnValue({ right: 0 } as DOMRect);
        tabs.parentElement.classList.add("collapsed");
        await refreshFrame();
        expect(doc.querySelector("[data-kronos-frame-shell] path").getAttribute("d")).not.toBe(expandedPath);
        expect(doc.documentElement.style.getPropertyValue("--kronos-canvas-tools-start")).toBe("206px");
        doc.documentElement.setAttribute("data-kronos-full-chat", "");
        doc.documentElement.setAttribute("data-kronos-sidebar-open", "");
        doc.documentElement.style.setProperty("--kronos-sidebar-width", "200px");
        await refreshFrame();
        expect(doc.documentElement.hasAttribute("data-kronos-chat-frame")).toBe(true);
        expect(computed("[data-kronos-history-docked]").position).toBe("fixed");
        expect(computed('nav[aria-label="KronOS tools"] button').fontSize).not.toBe("0px");
        const headerMeasure = vi.spyOn(doc.querySelector("[data-titlebar-left]"), "getBoundingClientRect");
        const streamingText = doc.createElement("p");
        doc.body.append(streamingText);
        for (let index = 0; index < 100; index++) {
            streamingText.className = `stream-${index}`;
            streamingText.textContent = `Token ${index}`;
        }
        await refreshFrame();
        expect(headerMeasure).not.toHaveBeenCalled();
        doc.documentElement.style.setProperty("--kronos-sidebar-width", "210px");
        await refreshFrame();
        expect(headerMeasure).toHaveBeenCalledOnce();
        headerMeasure.mockRestore();
        streamingText.remove();
        doc.documentElement.setAttribute("data-kronos-sidebar-compact", "");
        expect(computed('nav[aria-label="KronOS tools"] button').width).toBe("28px");
        expect(computed('nav[aria-label="KronOS tools"] button').fontSize).toBe("0px");
        doc.documentElement.setAttribute("data-kronos-floating-chat", "");
        await refreshFrame();
        expect(doc.documentElement.hasAttribute("data-kronos-chat-frame")).toBe(false);
        expect(computed("[data-kronos-history-docked]").position).not.toBe("fixed");
        expect(computed('nav[aria-label="KronOS tools"] button').fontSize).not.toBe("0px");
        doc.documentElement.removeAttribute("data-kronos-floating-chat");
        doc.documentElement.removeAttribute("data-kronos-full-chat");
        doc.documentElement.removeAttribute("data-kronos-sidebar-open");
        doc.documentElement.removeAttribute("data-kronos-sidebar-compact");
        await refreshFrame();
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
        expect(doc.documentElement.style.getPropertyValue("--kronos-canvas-tabs-offset")).toBe("");
        expect(doc.documentElement.style.getPropertyValue("--kronos-canvas-tools-start")).toBe("");
    } finally {
        await act(async () => root.unmount());
        host.remove();
        iframe.remove();
        vi.unstubAllGlobals();
        frame.enabled = true;
        frame.inset = 9;
    }
});
