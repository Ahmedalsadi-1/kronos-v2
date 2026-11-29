import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fullComputerBounds, setFullComputerWindow } from "./full-computer-window";

function fixture() {
    const window = Object.assign(new EventEmitter(), {
        bounds: { x: 100, y: 80, width: 1200, height: 800 },
        getBounds() {
            return { ...this.bounds };
        },
        setBounds: vi.fn(function (bounds) {
            window.bounds = bounds;
        }),
        isMaximized: () => false,
        isFullScreen: () => false,
        isDestroyed: () => false,
        unmaximize: vi.fn(),
        maximize: vi.fn(),
    });
    return window;
}
const Area = { x: 1440, y: 25, width: 1920, height: 1055 };
afterEach(() => vi.useRealTimers());

describe("full computer window", () => {
    it("uses the selected display's top-right work area and fits smaller screens", () => {
        expect(fullComputerBounds(Area)).toEqual({ x: 2848, y: 37, width: 500, height: 660 });
        expect(fullComputerBounds({ x: -800, y: 20, width: 450, height: 600 })).toEqual({
            x: -788,
            y: 32,
            width: 426,
            height: 576,
        });
    });
    it("keeps status read-only, captures original bounds once and restores them", async () => {
        const window = fixture();
        const original = window.getBounds();
        expect(await setFullComputerWindow(window as any, Area)).toEqual({ enabled: false, compact: false });
        expect(window.setBounds).not.toHaveBeenCalled();
        await setFullComputerWindow(window as any, Area, true, true);
        expect(window.getBounds()).toEqual(fullComputerBounds(Area));
        await setFullComputerWindow(window as any, Area, true, true);
        await setFullComputerWindow(window as any, { x: 0, y: 0, width: 1920, height: 1080 }, false, true);
        expect(window.getBounds()).toEqual(original);
    });
    it("animates without overshoot and cleans up its close listener", async () => {
        vi.useFakeTimers();
        const window = fixture();
        const result = setFullComputerWindow(window as any, Area, true);
        await vi.advanceTimersByTimeAsync(400);
        await result;
        expect(window.getBounds()).toEqual(fullComputerBounds(Area));
        expect(window.listenerCount("closed")).toBe(0);
        for (const [bounds] of window.setBounds.mock.calls) {
            expect(bounds.width).toBeGreaterThanOrEqual(500);
            expect(bounds.width).toBeLessThanOrEqual(1200);
        }
    });
    it("cancels a pending entrance when exiting", async () => {
        vi.useFakeTimers();
        const window = fixture();
        const original = window.getBounds();
        const entering = setFullComputerWindow(window as any, Area, true);
        await vi.advanceTimersByTimeAsync(80);
        await setFullComputerWindow(window as any, { x: 0, y: 0, width: 1920, height: 1080 }, false, true);
        await entering;
        await vi.advanceTimersByTimeAsync(500);
        expect(window.getBounds()).toEqual(original);
    });
    it("settles an animation when the window closes", async () => {
        vi.useFakeTimers();
        const window = fixture();
        const entering = setFullComputerWindow(window as any, Area, true);
        window.emit("closed");
        await entering;
        expect(vi.getTimerCount()).toBe(0);
        expect(window.listenerCount("closed")).toBe(0);
    });
    it("expands for workspace content while keeping Full computer selected until explicit exit", async () => {
        const window = fixture();
        const original = window.getBounds();
        const area = { x: 0, y: 0, width: 1920, height: 1080 };
        await setFullComputerWindow(window as any, area, true, true);
        expect(await setFullComputerWindow(window as any, area, undefined, true, undefined, false)).toEqual({
            enabled: true,
            compact: false,
        });
        expect(window.getBounds()).toEqual(original);
        expect(await setFullComputerWindow(window as any, area)).toEqual({ enabled: true, compact: false });
        const calls = window.setBounds.mock.calls.length;
        await setFullComputerWindow(window as any, area, undefined, true, undefined, false);
        expect(window.setBounds).toHaveBeenCalledTimes(calls);
        await setFullComputerWindow(window as any, area, true, true);
        expect(window.getBounds()).toEqual(fullComputerBounds(area));
        expect(await setFullComputerWindow(window as any, area, false, true)).toEqual({
            enabled: false,
            compact: false,
        });
        expect(window.getBounds()).toEqual(original);
    });
});
