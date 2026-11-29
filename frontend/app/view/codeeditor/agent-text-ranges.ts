// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { agentLabelForSource } from "@/app/tab/os-agent-presence";
import {
    agentActivityTimeline,
    subscribeAgentActivityStream,
    type LiveAgentSurfaceActivity,
} from "@/types/agent-activity";
import { resolveTextEdits, resolveTextTarget, type AgentTextSpan } from "@/types/agent-text-range";
import type * as Monaco from "monaco-editor";
import "./agent-text-ranges.css";

export function mountAgentTextRanges(
    editor: Monaco.editor.IStandaloneCodeEditor,
    api: typeof Monaco,
    blockId: string,
    fileName?: string | (() => string)
) {
    const entries = new Map<
        string,
        {
            activity: LiveAgentSurfaceActivity;
            decorations: Monaco.editor.IEditorDecorationsCollection;
            widget: Monaco.editor.IContentWidget;
            label: HTMLElement;
            expected?: string;
            spans?: AgentTextSpan[];
            timer: ReturnType<typeof setTimeout>;
        }
    >();
    const matches = (activity: LiveAgentSurfaceActivity) =>
        activity.filepath
            ? activity.filepath === (typeof fileName === "function" ? fileName() : fileName)
            : activity.blockid === blockId;
    const clear = (key: string) => {
        const entry = entries.get(key);
        if (!entry) return;
        clearTimeout(entry.timer);
        entry.decorations.clear();
        editor.removeContentWidget(entry.widget);
        entries.delete(key);
    };
    const range = (span: AgentTextSpan) => {
        const model = editor.getModel();
        const start = model.getPositionAt(span.start),
            end = model.getPositionAt(span.end);
        return new api.Range(start.lineNumber, start.column, end.lineNumber, end.column);
    };
    const render = (entry: ReturnType<typeof entries.get>) => {
        const model = editor.getModel();
        if (!entry || !model) return;
        if (!matches(entry.activity)) {
            entry.decorations.clear();
            entry.label.hidden = true;
            editor.layoutContentWidget(entry.widget);
            return;
        }
        const value = model.getValue();
        const target = entry.activity.textRange;
        const resolved = resolveTextTarget(value, target, entry.activity.phase === "succeeded");
        let spans = entry.expected === value ? entry.spans : resolved ? [resolved] : [];
        if (
            entry.activity.phase === "succeeded" &&
            (target.after != null || target.edits) &&
            entry.expected != null &&
            entry.expected !== value
        )
            spans = [];
        if (target.startLine && entry.expected !== value) spans = [];
        if (target.edits && entry.expected !== value && entry.activity.phase !== "succeeded")
            spans = target.edits.map((edit) => resolveTextTarget(value, edit)).filter(Boolean);
        entry.decorations.set(
            (spans ?? []).map((span) => ({
                range: range(span),
                options: {
                    className: "kronos-agent-text-selection",
                    afterContentClassName: "kronos-agent-text-caret",
                    stickiness: api.editor.TrackedRangeStickiness.NeverGrowsWhenTypingAtEdges,
                },
            }))
        );
        entry.label.hidden = !spans?.length;
        editor.layoutContentWidget(entry.widget);
    };
    const receive = (activity: LiveAgentSurfaceActivity) => {
        const identityMatches = matches(activity);
        if (!identityMatches || !activity.textRange || !editor.getModel()) return;
        const key = activity.runid ?? activity.sessionid ?? activity.source;
        if (["failed", "cancelled", "paused", "awaiting-approval"].includes(activity.phase)) {
            clear(key);
            return;
        }
        if (!["running", "verifying", "succeeded"].includes(activity.phase)) return;
        let entry = entries.get(key);
        if (!entry) {
            if (entries.size >= 8) clear(entries.keys().next().value);
            const label = document.createElement("div");
            label.className = "kronos-agent-text-label";
            label.style.marginTop = "13px";
            label.style.marginLeft = "15px";
            const widget: Monaco.editor.IContentWidget = {
                getId: () => `kronos-agent-text-${key}`,
                getDomNode: () => label,
                getPosition: () => {
                    const position = entries.get(key)?.decorations.getRange(0)?.getEndPosition();
                    return position && !label.hidden
                        ? {
                              position,
                              preference: [
                                  api.editor.ContentWidgetPositionPreference.BELOW,
                                  api.editor.ContentWidgetPositionPreference.ABOVE,
                              ],
                          }
                        : null;
                },
            };
            entry = { activity, decorations: editor.createDecorationsCollection(), widget, label, timer: undefined };
            entries.set(key, entry);
            editor.addContentWidget(widget);
        }
        const targetChanged = JSON.stringify(entry.activity.textRange) !== JSON.stringify(activity.textRange);
        if (targetChanged) {
            entry.expected = undefined;
            entry.spans = undefined;
        }
        const text = editor.getModel().getValue();
        if (activity.textRange.startLine && entry.expected == null) entry.expected = text;
        const edit = resolveTextEdits(text, activity.textRange);
        if (edit) {
            entry.expected = edit.expected;
            entry.spans = edit.spans;
        } else if (activity.textRange.startLine) {
            const span = resolveTextTarget(text, activity.textRange);
            entry.spans = span ? [span] : [];
        }
        entry.activity = activity;
        entry.label.textContent = `${agentLabelForSource(activity.source)} · ${activity.phase === "succeeded" ? (activity.textRange.after != null || activity.textRange.edits ? "edited" : "selected") : activity.textRange.after != null || activity.textRange.edits ? "editing" : "selecting"}`;
        const [identity, ...details] = entry.label.textContent.split(" · ");
        const name = document.createElement("span");
        name.className = "kronos-agent-text-label-name";
        name.textContent = identity;
        const doing = document.createElement("span");
        doing.className = "kronos-agent-text-label-doing";
        doing.textContent = details.join(" · ");
        entry.label.replaceChildren(name, doing);

        clearTimeout(entry.timer);
        entry.timer = setTimeout(() => clear(key), activity.phase === "succeeded" ? 5000 : 15000);
        render(entry);
    };
    const unsubscribe = subscribeAgentActivityStream(receive);
    const content = editor.onDidChangeModelContent(() => entries.forEach(render));
    const model = editor.onDidChangeModel(() => [...entries.keys()].forEach(clear));
    for (const activity of agentActivityTimeline.getAll().filter((event) => Date.now() - event.timestamp < 5000))
        receive(activity);
    const dispose = () => {
        unsubscribe();
        content.dispose();
        model.dispose();
        [...entries.keys()].forEach(clear);
    };
    dispose.refresh = () => entries.forEach(render);
    return dispose;
}
