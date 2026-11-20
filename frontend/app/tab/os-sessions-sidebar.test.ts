import { describe, expect, it } from "vitest";
import { clampSessionsSidebarWidth, resolveSessionsSidebarResize } from "./os-sessions-sidebar";

describe("sessions sidebar", () => {
    it("snaps to compact below the expanded minimum and expands when dragged back out", () => {
        expect(resolveSessionsSidebarResize(139, 1200, 38)).toEqual({ compact: true, width: 38 });
        expect(resolveSessionsSidebarResize(140, 1200, 38)).toEqual({ compact: false, width: 140 });
        expect(resolveSessionsSidebarResize(250, 1200, 38)).toEqual({ compact: false, width: 250 });
        expect(resolveSessionsSidebarResize(50, 1200, 60)).toEqual({ compact: true, width: 60 });
        expect(resolveSessionsSidebarResize(NaN, 1200, 38)).toEqual({ compact: false, width: 200 });
    });
    it("keeps a usable chat surface when the window narrows", () => {
        expect(clampSessionsSidebarWidth(600, 1200)).toBe(320);
        expect(clampSessionsSidebarWidth(600, 600)).toBeCloseTo(168);
        expect(clampSessionsSidebarWidth(50, 1200)).toBe(140);
        expect(clampSessionsSidebarWidth(NaN, 1200)).toBe(200);
    });
});
