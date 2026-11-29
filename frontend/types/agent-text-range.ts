// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export type AgentTextTarget = {
    before?: string;
    after?: string;
    startLine?: number;
    endLine?: number;
    edits?: { before: string; after: string }[];
};
export type AgentTextSpan = { start: number; end: number };

export function textTargetFromAgentInput(input?: Record<string, unknown>): AgentTextTarget | undefined {
    if (!input) return;
    if (Array.isArray(input.edits) && input.edits.length > 0 && input.edits.length <= 16) {
        const edits = input.edits.map((edit) => {
            if (!edit || typeof edit !== "object" || Array.isArray(edit.edits)) return undefined;
            return textTargetFromAgentInput(edit as Record<string, unknown>);
        });
        if (edits.every((edit) => edit?.before && edit.after != null))
            return { edits: edits.map((edit) => ({ before: edit.before, after: edit.after })) };
    }
    const patch = input.patch ?? input.patch_text ?? input.input;
    if (typeof patch === "string" && patch.length <= 65536) {
        if ((patch.match(/^\*\*\* (?:Update|Add|Delete) File:/gm)?.length ?? 0) > 1) return;
        const edits: { before: string; after: string }[] = [];
        let before: string[] = [],
            after: string[] = [],
            inHunk = false;
        const flush = () => {
            if (before.length && before.join("\n") !== after.join("\n"))
                edits.push({ before: before.join("\n"), after: after.join("\n") });
            before = [];
            after = [];
        };
        for (const line of patch.split("\n")) {
            if (line.startsWith("@@")) {
                flush();
                inHunk = true;
                continue;
            }
            if (line.startsWith("***") || line.startsWith("--- ") || line.startsWith("+++ ")) {
                flush();
                inHunk = false;
                continue;
            }
            if (!inHunk) continue;
            if (line.startsWith(" ")) {
                before.push(line.slice(1));
                after.push(line.slice(1));
            } else if (line.startsWith("-")) before.push(line.slice(1));
            else if (line.startsWith("+")) after.push(line.slice(1));
        }
        flush();
        if (edits.length && edits.length <= 16) return { edits };
    }
    const before = input.old_string ?? input.old_text ?? input.oldText ?? input.search;
    const after = input.new_string ?? input.new_text ?? input.newText ?? input.replace;
    if (typeof before === "string" && before.length && before.length <= 65536) {
        return { before, ...(typeof after === "string" && after.length <= 65536 ? { after } : {}) };
    }
    if (typeof input.content === "string" && input.content.length <= 65536) return { after: input.content };
    const start = input.start_line ?? input.startLine;
    const end =
        input.end_line ??
        input.endLine ??
        (Number.isInteger(input.limit) && Number.isInteger(start) ? Number(start) + Number(input.limit) - 1 : start);
    if (Number.isInteger(start) && Number(start) >= 1 && Number.isInteger(end) && Number(end) >= Number(start))
        return { startLine: Number(start), endLine: Number(end) };
}

export function uniqueTextSpan(text: string, needle: string): AgentTextSpan | undefined {
    if (!needle) return;
    const start = text.indexOf(needle);
    if (start < 0 || text.indexOf(needle, start + 1) >= 0) return;
    return { start, end: start + needle.length };
}

export function resolveTextTarget(text: string, target: AgentTextTarget, applied = false): AgentTextSpan | undefined {
    const needle = (applied || target.before == null) && target.after != null ? target.after : target.before;
    if (needle != null) return uniqueTextSpan(text, needle);
    if (!target.startLine) return;
    const lines = text.split("\n");
    if (target.startLine > lines.length || (target.endLine ?? target.startLine) > lines.length) return;
    const start = lines.slice(0, target.startLine - 1).reduce((total, line) => total + line.length + 1, 0);
    const endLine = target.endLine ?? target.startLine;
    return { start, end: start + lines.slice(target.startLine - 1, endLine).join("\n").length };
}

export function changedTextSpan(before: string, after: string): AgentTextSpan | undefined {
    if (before === after) return;
    let start = 0;
    while (start < before.length && start < after.length && before[start] === after[start]) start++;
    let a = before.length,
        b = after.length;
    while (a > start && b > start && before[a - 1] === after[b - 1]) {
        a--;
        b--;
    }
    return { start, end: b };
}

export function resolveTextEdits(text: string, target: AgentTextTarget) {
    const edits =
        target.edits ??
        (target.before != null && target.after != null ? [{ before: target.before, after: target.after }] : undefined);
    if (!edits) return;
    const resolved = edits.map((edit) => ({ ...edit, span: uniqueTextSpan(text, edit.before) }));
    if (resolved.some((edit) => !edit.span)) return;
    resolved.sort((a, b) => a.span.start - b.span.start);
    if (resolved.some((edit, index) => index > 0 && edit.span.start < resolved[index - 1].span.end)) return;
    let expected = text,
        shift = 0;
    const spans: AgentTextSpan[] = [];
    for (const edit of resolved) {
        const start = edit.span.start + shift;
        expected = expected.slice(0, start) + edit.after + expected.slice(edit.span.end + shift);
        const changed = target.edits ? changedTextSpan(edit.before, edit.after) : undefined;
        spans.push(
            changed
                ? { start: start + changed.start, end: start + changed.end }
                : { start, end: start + edit.after.length }
        );
        shift += edit.after.length - edit.before.length;
    }
    return { expected, spans };
}

export type DocumentAgentRange = { key: string; content: string; span: AgentTextSpan; label: string; at: number };
const DocumentRanges = new Map<string, DocumentAgentRange>();
export const DocumentAgentRangeEvent = "kronos:document-agent-range";
export function publishDocumentAgentSelection(
    key: string,
    content: string,
    span: AgentTextSpan,
    label = "KronOS Agent · selecting"
) {
    if (typeof window === "undefined") return;
    const detail = { key, content, span, label, at: Date.now() };
    DocumentRanges.delete(key);
    DocumentRanges.set(key, detail);
    if (DocumentRanges.size > 16) DocumentRanges.delete(DocumentRanges.keys().next().value);
    window.dispatchEvent(new CustomEvent(DocumentAgentRangeEvent, { detail }));
}
export function publishDocumentAgentRange(key: string, before: string, after: string) {
    const span = changedTextSpan(before, after);
    if (!span || typeof window === "undefined") return;
    publishDocumentAgentSelection(key, after, span, "KronOS Agent · edited");
}
export function currentDocumentAgentRange(key: string) {
    const value = DocumentRanges.get(key);
    if (!value || Date.now() - value.at > 5000) {
        DocumentRanges.delete(key);
        return;
    }
    return value;
}
