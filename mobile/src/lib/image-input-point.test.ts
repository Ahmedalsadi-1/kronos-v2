import { describe, expect, it } from "vitest";
import { imageInputPoint } from "./image-input-point";

describe("desktop screenshot input coordinates", () => {
    const dimensions = {
        bounds: { left: 10, top: 20, width: 300, height: 300 },
        naturalWidth: 2400,
        naturalHeight: 1200,
        width: 1200,
        height: 600,
    };
    it("ignores letterboxing around a contained image", () => {
        expect(imageInputPoint({ ...dimensions, clientX: 100, clientY: 30 })).toBeUndefined();
    });
    it("maps screenshot pixels to logical input pixels rather than retina pixels", () => {
        expect(imageInputPoint({ ...dimensions, clientX: 160, clientY: 170 })).toEqual({ x: 600, y: 300 });
    });
    it("refuses a missing or invalid logical size", () => {
        expect(imageInputPoint({ ...dimensions, width: 0, clientX: 160, clientY: 170 })).toBeUndefined();
    });
});
