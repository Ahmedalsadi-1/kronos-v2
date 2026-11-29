// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { observeHudLayout } from "./observe-layout";

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

it("measures streamed text and lazy viewport replacement once per frame without idle polling", async () => {
    vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const frames = new Map<number, FrameRequestCallback>();
    let sequence = 0;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
        frames.set(++sequence, callback);
        return sequence;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
        frames.delete(id);
    });
    let resized: () => void;
    const observe = vi.fn();
    const unobserve = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resized = callback;
            }
            observe = observe;
            unobserve = unobserve;
            disconnect = disconnect;
        }
    );
    const root = document.createElement("main");
    document.body.append(root);
    const measure = vi.fn(() => root.style.setProperty("--hud-band-height", "120px"));
    const stop = observeHudLayout(root, measure);
    const flush = async () => {
        await Promise.resolve();
        const pending = [...frames.values()];
        frames.clear();
        pending.forEach((callback) => callback(0));
        await Promise.resolve();
    };
    expect(measure).toHaveBeenCalledTimes(1);
    root.innerHTML = '<div data-slot="aui_thread-viewport"><div data-slot="aui_thread-content">Hello</div></div>';
    const viewport = root.firstElementChild;
    resized();
    window.dispatchEvent(new Event("resize"));
    await flush();
    expect(measure).toHaveBeenCalledTimes(2);
    expect(observe).toHaveBeenCalledWith(viewport);
    expect(frames.size).toBe(0);
    root.querySelector('[data-slot="aui_thread-content"]').firstChild.textContent = "Hello again";
    await flush();
    expect(measure).toHaveBeenCalledTimes(3);
    root.replaceChildren();
    await flush();
    expect(unobserve).toHaveBeenCalledWith(viewport);
    expect(frames.size).toBe(0);
    resized();
    stop();
    expect(disconnect).toHaveBeenCalledOnce();
    expect(frames.size).toBe(0);
    root.append(document.createElement("p"));
    await flush();
    expect(measure).toHaveBeenCalledTimes(4);
});

it("defers background layout work and catches up when the document becomes visible", async () => {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    let frame: FrameRequestCallback;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
        frame = callback;
        return 1;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        }
    );
    const root = document.createElement("main");
    document.body.append(root);
    const measure = vi.fn();
    const stop = observeHudLayout(root, measure);
    root.append(document.createElement("p"));
    await Promise.resolve();
    expect(measure).not.toHaveBeenCalled();
    expect(frame).toBeUndefined();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    frame(0);
    expect(measure).toHaveBeenCalledOnce();
    stop();
});
