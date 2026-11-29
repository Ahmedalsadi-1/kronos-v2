// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it } from "vitest";
import { isScene3dPath, makeScene3dDemo, validateScene3d } from "./scene3d";

describe("editable scene document", () => {
    it("recognizes the project suffix without treating arbitrary JSON as a scene", () => {
        expect(isScene3dPath("/models/room.KRONOS3D.JSON")).toBe(true);
        expect(isScene3dPath("/models/room.json")).toBe(false);
        expect(isScene3dPath("/models/room.kronos3d.json.bak")).toBe(false);
    });
    it.each([
        { provider: "other" },
        { provider: "Tripo", taskId: "../../other" },
        { provider: "Tripo", taskId: 42 },
        "Tripo",
    ])("rejects malformed source attribution: %j", (provenance) => {
        const document = makeScene3dDemo();
        document.nodes[0].provenance = provenance as any;
        expect(() => validateScene3d(document)).toThrow("Invalid KronOS scene");
    });
    it("preserves valid source attribution through validation", () => {
        const document = makeScene3dDemo();
        document.nodes[0].provenance = { provider: "Tripo", taskId: "task-123" };
        expect(validateScene3d(document).nodes[0].provenance).toEqual(document.nodes[0].provenance);
    });
    it("rejects geometry on a primitive instead of persisting an unloadable scene", () => {
        const document = makeScene3dDemo();
        document.nodes[0].geometry = {} as any;
        expect(() => validateScene3d(document)).toThrow("Invalid KronOS scene");
    });
});
