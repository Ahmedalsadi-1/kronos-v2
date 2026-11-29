// @vitest-environment jsdom
import { publishAgentActivity } from "@/types/agent-activity";
import { expect, it, vi } from "vitest";
import { mountAgentTextRanges } from "./agent-text-ranges";
it("shows exact tool edits, waits for matching contents and never changes the human selection", () => {
    let value = "start target end",
        content: () => void;
    let decorations: any[] = [];
    class Range {
        constructor(
            public startLineNumber: number,
            public startColumn: number,
            public endLineNumber: number,
            public endColumn: number
        ) {}
        getEndPosition() {
            return { lineNumber: this.endLineNumber, column: this.endColumn };
        }
    }
    const editor = {
        getModel: () => ({
            getValue: () => value,
            getPositionAt: (offset: number) => ({ lineNumber: 1, column: offset + 1 }),
        }),
        createDecorationsCollection: () => ({
            set: (next: any[]) => {
                decorations = next;
            },
            clear: () => {
                decorations = [];
            },
            getRange: (index: number) => decorations[index]?.range,
        }),
        addContentWidget: vi.fn(),
        removeContentWidget: vi.fn(),
        layoutContentWidget: vi.fn(),
        onDidChangeModelContent: (callback: () => void) => {
            content = callback;
            return { dispose: vi.fn() };
        },
        onDidChangeModel: () => ({ dispose: vi.fn() }),
        setSelection: vi.fn(),
        focus: vi.fn(),
    };
    const api = {
        Range,
        editor: {
            TrackedRangeStickiness: { NeverGrowsWhenTypingAtEdges: 1 },
            ContentWidgetPositionPreference: { ABOVE: 1, BELOW: 2 },
        },
    };
    const dispose = mountAgentTextRanges(editor as any, api as any, "editor", "/project/spec.md");
    const event = {
        source: "hermes" as const,
        surface: "file" as const,
        action: "type" as const,
        filepath: "/project/spec.md",
        runid: crypto.randomUUID(),
        textRange: { before: "target", after: "replacement" },
    };
    try {
        publishAgentActivity({ ...event, phase: "running" });
        expect(decorations[0].range.startColumn).toBe(7);
        value = "start replacement end";
        content();
        expect(decorations[0].range.endColumn).toBe(18);
        publishAgentActivity({ ...event, phase: "succeeded" });
        expect(decorations).toHaveLength(1);
        value = "human changed everything";
        content();
        expect(decorations).toHaveLength(0);
        expect(editor.setSelection).not.toHaveBeenCalled();
        expect(editor.focus).not.toHaveBeenCalled();
        publishAgentActivity({ ...event, phase: "failed" });
        expect(editor.removeContentWidget).toHaveBeenCalled();
    } finally {
        dispose();
    }
});
