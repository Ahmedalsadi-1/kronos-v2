// @vitest-environment jsdom
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useGrabScroll } from "./use-grab-scroll";

let root: Root;
let host: HTMLDivElement;

function Probe() {
    const ref = useRef<HTMLDivElement>(null);
    const { grabbing, onMouseDown } = useGrabScroll(ref);
    return <div ref={ref} onMouseDown={onMouseDown} data-grabbing={grabbing} />;
}

beforeEach(async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    await act(async () => root.render(<Probe />));
});

afterEach(async () => {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
});

async function start() {
    const el = host.firstElementChild as HTMLDivElement;
    Object.defineProperties(el, {
        scrollWidth: { value: 1000 },
        clientWidth: { value: 200 },
        scrollHeight: { value: 100 },
        clientHeight: { value: 100 },
    });
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({ right: 200, bottom: 100 } as DOMRect);
    await act(async () => {
        el.dispatchEvent(new MouseEvent("mousedown", { button: 0, clientX: 50, clientY: 40, bubbles: true }));
    });
    return el;
}

it("stops a live pan when its scroll container unmounts", async () => {
    const el = await start();
    expect(el.dataset.grabbing).toBe("true");
    await act(async () => root.unmount());
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 10, clientY: 10 }));
    expect(el.scrollLeft).toBe(0);
});

it("ends the pan on blur and ignores subsequent pointer movement", async () => {
    const el = await start();
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 30, clientY: 40 }));
    expect(el.scrollLeft).toBe(20);
    await act(async () => window.dispatchEvent(new Event("blur")));
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 10, clientY: 40 }));
    expect(el.scrollLeft).toBe(20);
    expect(el.dataset.grabbing).toBe("false");
});
