import { describe, expect, it } from "vitest";
import { isBlenderCanvasSurface } from "./blender-surface";

describe("Blender canvas presentation", () => {
    it("uses a transparent scene for a new project or individual asset", () => {
        expect(isBlenderCanvasSurface({ view: "blenderproject" })).toBe(true);
        expect(isBlenderCanvasSurface({ view: "blenderproject", "blender:object": "Cube" })).toBe(true);
    });
    it("preserves specialized native editors and explicit legacy surfaces", () => {
        for (const meta of [
            { view: "term" },
            { view: "blenderproject", "blender:canvas": false },
            { view: "blenderproject", "blender:windowid": "native-window" },
            { view: "blenderproject", "blender:catalogkind": "panels" },
        ])
            expect(isBlenderCanvasSurface(meta)).toBe(false);
    });
});
