// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { ChromeBackground } from "./os-chat-start-visuals";

it("stops GPU work offscreen and on reduced-motion changes, and releases resources on unmount", async () => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const draw = vi.fn();
    const deleteBuffer = vi.fn();
    const deleteShader = vi.fn();
    const deleteProgram = vi.fn();
    const gl = new Proxy(
        {
            getShaderParameter: () => true,
            getProgramParameter: () => true,
            isContextLost: () => false,
            drawArrays: draw,
            deleteBuffer,
            deleteShader,
            deleteProgram,
        },
        {
            get(target, name) {
                if (name in target) return target[name];
                return () => ({});
            },
        }
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(gl as any);
    const frames = new Map<number, FrameRequestCallback>();
    let sequence = 0;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
        frames.set(++sequence, callback);
        return sequence;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
        frames.delete(id);
    });
    const media = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal("matchMedia", () => media);
    let intersect: (entries: { isIntersecting: boolean }[]) => void;
    let resize: () => void;
    const intersectionStop = vi.fn();
    const resizeStop = vi.fn();
    vi.stubGlobal(
        "IntersectionObserver",
        class {
            constructor(callback: typeof intersect) {
                intersect = callback;
            }
            observe() {}
            disconnect = intersectionStop;
        }
    );
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = resizeStop;
        }
    );
    const host = document.createElement("main");
    document.body.append(host);
    const root = createRoot(host);
    try {
        await act(async () => root.render(<ChromeBackground variation={{ seed: 1, purple: false }} />));
        resize();
        expect(draw).not.toHaveBeenCalled();
        intersect([{ isIntersecting: true }]);
        expect(draw).toHaveBeenCalledOnce();
        expect(frames.size).toBe(1);
        await act(async () => host.setAttribute("data-reduced-motion", "true"));
        expect(frames.size).toBe(0);
        expect(draw).toHaveBeenCalledTimes(2);
        await act(async () => host.removeAttribute("data-reduced-motion"));
        expect(frames.size).toBe(1);
        hidden.mockReturnValue(true);
        document.dispatchEvent(new Event("visibilitychange"));
        expect(frames.size).toBe(0);
        draw.mockClear();
        resize();
        expect(draw).not.toHaveBeenCalled();
        hidden.mockReturnValue(false);
        document.dispatchEvent(new Event("visibilitychange"));
        expect(frames.size).toBe(1);
        intersect([{ isIntersecting: false }]);
        expect(frames.size).toBe(0);
    } finally {
        await act(async () => root.unmount());
        expect(resizeStop).toHaveBeenCalledOnce();
        expect(intersectionStop).toHaveBeenCalledOnce();
        expect(deleteBuffer).toHaveBeenCalledOnce();
        expect(deleteShader).toHaveBeenCalledTimes(2);
        expect(deleteProgram).toHaveBeenCalledOnce();
        expect(frames.size).toBe(0);
        host.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    }
});
