import { describe, expect, it } from "vitest";
import { changedTextSpan, resolveTextTarget, textTargetFromAgentInput } from "./agent-text-range";
describe("agent text ranges", () => {
    it("resolves exact unique text and rejects ambiguous selections", () => {
        expect(resolveTextTarget("prefix target suffix", { before: "target" })).toEqual({ start: 7, end: 13 });
        expect(resolveTextTarget("target target", { before: "target" })).toBeUndefined();
        expect(resolveTextTarget("unrelated", { before: "target" })).toBeUndefined();
    });
    it("tracks end-exclusive UTF-16 positions for insertions and deletions", () => {
        expect(changedTextSpan("🐈 cat", "🐈 kitten")).toEqual({ start: 3, end: 9 });
        expect(changedTextSpan("aDELETEb", "ab")).toEqual({ start: 1, end: 1 });
        expect(changedTextSpan("same", "same")).toBeUndefined();
    });
    it("accepts explicit one-based lines and rejects out-of-document or ambiguous offsets", () => {
        expect(resolveTextTarget("one\ntwo\nthree", { startLine: 2, endLine: 3 })).toEqual({ start: 4, end: 13 });
        expect(resolveTextTarget("one", { startLine: 2 })).toBeUndefined();
        expect(textTargetFromAgentInput({ offset: 5 })).toBeUndefined();
    });
    it("preserves deletion metadata and only recognizes actual replacement fields", () => {
        expect(textTargetFromAgentInput({ old_string: "delete", new_string: "" })).toEqual({
            before: "delete",
            after: "",
        });
        expect(textTargetFromAgentInput({ command: "echo fake typing" })).toBeUndefined();
    });
});

it("resolves multiple patch hunks and rebases later offsets after insertions", async () => {
    const { resolveTextEdits } = await import("./agent-text-range");
    const target = textTargetFromAgentInput({
        patch: "*** Begin Patch\n*** Update File: spec.md\n@@\n-one\n+longer one\n@@\n-three\n+four\n*** End Patch",
    });
    expect(target.edits).toHaveLength(2);
    expect(resolveTextEdits("one\ntwo\nthree", target)).toEqual({
        expected: "longer one\ntwo\nfour",
        spans: [
            { start: 0, end: 7 },
            { start: 15, end: 19 },
        ],
    });
    expect(resolveTextEdits("one\none\nthree", target)).toBeUndefined();
    expect(
        textTargetFromAgentInput({ patch: "*** Update File: a\n@@\n-old\n+new\n*** Update File: b\n@@\n-old\n+new" })
    ).toBeUndefined();
});
