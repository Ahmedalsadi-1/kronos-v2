import { describe, expect, it } from "vitest";
import { expandBlenderViewport, fitBlenderViewport } from "./blender-viewport";

const Workspace = { left: -1000, top: -800, right: 1600, bottom: 1200 };
describe("Blender overflow viewport", () => {
    it("extends beyond the old widget edges when an asset grows or moves", () => {
        const result = expandBlenderViewport(600, 400, { left: -250, top: -300, right: 1100, bottom: 800 }, Workspace);
        expect(result.left).toBeLessThan(-250);
        expect(result.top).toBeLessThan(-300);
        expect(result.left + result.width).toBeGreaterThan(1100);
        expect(result.top + result.height).toBeGreaterThan(800);
    });
    it("bounds allocation to the visible workspace rather than a large offscreen object", () => {
        const result = expandBlenderViewport(600, 400, { left: -1e9, top: -1e9, right: 1e9, bottom: 1e9 }, Workspace);
        expect(result).toEqual({ left: -1000, top: -800, width: 2600, height: 2000 });
    });
    it("keeps a positive backing buffer for an asset outside the current workspace", () => {
        const result = expandBlenderViewport(
            600,
            400,
            { left: 0, top: 0, right: 100, bottom: 100 },
            { left: 1000, top: 1000, right: 1600, bottom: 1400 }
        );
        expect(result.width).toBeGreaterThan(0);
        expect(result.height).toBeGreaterThan(0);
    });
});

describe("bounded Blend scene", () => {
    it("fits a landscape render inside a tall media tab with letterboxing", () => {
        const view = fitBlenderViewport(400, 800, "1.7777777777777777");
        expect(view.width).toBe(400);
        expect(view.height).toBe(225);
        expect(view.top).toBe(287.5);
        expect(view.left).toBe(0);
    });
    it("keeps both axes inside a resized canvas box and ignores invalid ratios", () => {
        for (const ratio of ["auto", "1", "0.5625", "0", "NaN"]) {
            const view = fitBlenderViewport(900, 300, ratio);
            expect(view.left).toBeGreaterThanOrEqual(0);
            expect(view.top).toBeGreaterThanOrEqual(0);
            expect(view.left + view.width).toBeLessThanOrEqual(900);
            expect(view.top + view.height).toBeLessThanOrEqual(300);
        }
    });
});
