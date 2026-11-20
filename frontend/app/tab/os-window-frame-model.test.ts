import { describe, expect, it } from "vitest";
import { normalizeWindowFrame, windowFramePath } from "./os-window-frame-model";

describe("window frame preferences", () => {
    it("restores defaults and clamps malformed saved values", () => {
        expect(normalizeWindowFrame()).toEqual({ enabled: true, opacity: 85, inset: 9, transparency: true });
        expect(normalizeWindowFrame(false, -50, 400, false)).toEqual({
            enabled: false,
            opacity: 0,
            inset: 24,
            transparency: false,
        });
        expect(normalizeWindowFrame(true, NaN, Infinity).opacity).toBe(85);
        expect(normalizeWindowFrame(true, NaN, Infinity).inset).toBe(9);
    });
    it("keeps a clear control row when the titlebar has no room for a curve", () => {
        const narrow = windowFramePath(400, 600, 9, 210, 240, 0);
        expect(narrow).not.toContain("Q210");
        expect(narrow).not.toMatch(/NaN|Infinity/);
    });
    it("keeps split media flat at the top while rounding both content surfaces", () => {
        const path = windowFramePath(1200, 800, 9, 440, 940, 0, 209, 500);
        expect(path).not.toContain("Q440");
        expect(path).toContain("M229 44");
        expect(path).toContain("M520 44");
        expect(path).not.toMatch(/NaN|Infinity/);
    });
    it("curves the open gap and joins the zoom shelf to the bottom edge", () => {
        const path = windowFramePath(1200, 800, 9, 440, 940, 160);
        expect(path).toContain("Q440 5 458 5");
        expect(path).toContain("V755 H1031 q-20 0 -20 20 q0 16 -20 16");
    });
});
