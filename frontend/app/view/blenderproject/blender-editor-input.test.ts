// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import { blenderKey, blenderPointer } from "./blender-editor-input";

describe("Blender editor input", () => {
    it("keeps shortcuts, numeric input and navigation in Blender's event vocabulary", () => {
        expect(blenderKey("KeyG")).toBe("G");
        expect(blenderKey("Digit3")).toBe("THREE");
        expect(blenderKey("Numpad3")).toBe("NUMPAD_3");
        expect(blenderKey("Enter")).toBe("RET");
        expect(blenderKey("ArrowLeft")).toBe("LEFT_ARROW");
        expect(blenderKey("F3")).toBe("F3");
        expect(blenderKey("AudioVolumeUp")).toBeUndefined();
    });
    it("maps the actual displayed image bounds rather than the surrounding letterbox", () => {
        const rect = { left: 100, top: 200, width: 800, height: 400 };
        expect(blenderPointer(500, 300, rect)).toEqual({ x: 0.5, y: 0.25 });
        expect(blenderPointer(20, 700, rect)).toEqual({ x: 0, y: 1 });
        expect(() => blenderPointer(0, 0, { ...rect, width: 0 })).toThrow("not visible");
    });
});
