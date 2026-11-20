import { describe, expect, it } from "vitest";
import { getParentDirectory, goHistoryBack } from "./historyutil";

describe("file history without an initial path", () => {
    it.each([null, undefined, ""])("falls back to root for %s", (path) => {
        expect(getParentDirectory(path)).toBe("/");
        expect(goHistoryBack("file", path, {}, true)).toEqual({ file: "/", "history:forward": [path] });
    });

    it("preserves navigation to parent directories and stops at root", () => {
        expect(getParentDirectory("/workspace/file.txt")).toBe("/workspace");
        expect(getParentDirectory("/workspace")).toBe("/");
        expect(goHistoryBack("file", "/", {}, true)).toBeNull();
    });
});
