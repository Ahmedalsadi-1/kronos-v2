import { saveChatAppearance, useChatAppearance } from "./os-chat-appearance-store";
// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { useEffect, useRef, useState } from "react";
import {
    ChatLayoutRanges,
    normalizeChatAppearance,
    type ChatAppearance,
    type ChatLayoutNumber,
} from "./os-chat-appearance-model";

const SectionLabels = {
    search: "Workspace search",
    tools: "Conversation and tools",
    apps: "Workspace apps",
    history: "Chat history",
};

export function ChatAppearanceSettings() {
    const saved = useChatAppearance();
    const [draft, setDraft] = useState(saved);
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);
    const queue = useRef(Promise.resolve());
    const latest = useRef(draft);
    const saving = useRef(false);
    const serialized = JSON.stringify(saved);
    useEffect(() => {
        if (saving.current) return;
        const next = JSON.parse(serialized) as ChatAppearance;
        latest.current = next;
        setDraft(next);
    }, [serialized]);
    const update = (patch: Partial<ChatAppearance>) => {
        const next = normalizeChatAppearance({ ...latest.current, ...patch });
        latest.current = next;
        setDraft(next);
        return next;
    };
    const save = (next = latest.current) => {
        saving.current = true;
        setPending(true);
        const request = queue.current.then(async () => {
            try {
                saveChatAppearance(next);
                setError("");
            } catch {
                setError("Could not save this layout. Your changes are still here; choose Retry to save them.");
            }
        });
        queue.current = request;
        void request.finally(() => {
            if (queue.current === request) {
                saving.current = false;
                setPending(false);
            }
        });
    };
    return (
        <section aria-labelledby="chat-layout-heading" className="space-y-5 py-4">
            <div>
                <h2 id="chat-layout-heading" className="text-sm font-medium">
                    Chat layout
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Customize the frame, chat and sessions sidebar outside the canvas. Tabs stay above the content.
                    Changes save on this desktop.
                </p>
            </div>
            {(
                Object.entries(ChatLayoutRanges) as [ChatLayoutNumber, (typeof ChatLayoutRanges)[ChatLayoutNumber]][]
            ).map(([key, range]) => (
                <label key={key} className="block space-y-2 text-sm">
                    <span className="flex justify-between gap-4">
                        <span>{range.label}</span>
                        <output>
                            {draft[key]}
                            {range.unit}
                        </output>
                    </span>
                    <input
                        aria-label={range.label}
                        className="w-full cursor-pointer"
                        type="range"
                        min={range.min}
                        max={range.max}
                        step={1}
                        value={draft[key]}
                        onChange={(event) => update({ [key]: Number(event.target.value) })}
                        onPointerUp={() => save()}
                        onKeyUp={(event) => {
                            if (/^(Arrow|Home|End|Page)/.test(event.key)) save();
                        }}
                        onBlur={() => {
                            if (draft[key] !== saved[key]) save();
                        }}
                    />
                </label>
            ))}
            <label className="flex items-center justify-between gap-4 text-sm">
                Account and quick controls
                <select
                    aria-label="Account and quick controls"
                    className="cursor-pointer rounded-md border border-border bg-background p-2"
                    value={draft.controlsposition}
                    onChange={(event) =>
                        save(update({ controlsposition: event.target.value as ChatAppearance["controlsposition"] }))
                    }
                >
                    <option value="header">Top right</option>
                    <option value="sidebar">Sidebar footer</option>
                </select>
            </label>
            <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">Sidebar sections</legend>
                <p className="text-sm text-muted-foreground">
                    Choose which sections appear and their order in the scrolling sidebar.
                </p>
                {draft.sectionorder.map((section, index) => (
                    <div key={section} className="flex items-center gap-2 text-sm">
                        <label className="flex flex-1 cursor-pointer items-center gap-2">
                            <input
                                type="checkbox"
                                checked={!draft.hiddensections.includes(section)}
                                onChange={(event) =>
                                    save(
                                        update({
                                            hiddensections: event.target.checked
                                                ? draft.hiddensections.filter((item) => item !== section)
                                                : [...draft.hiddensections, section],
                                        })
                                    )
                                }
                            />
                            {SectionLabels[section]}
                        </label>
                        {([-1, 1] as const).map((direction) => (
                            <button
                                key={direction}
                                type="button"
                                className="cursor-pointer rounded border border-border px-2 py-1 disabled:opacity-40"
                                aria-label={`Move ${SectionLabels[section]} ${direction < 0 ? "up" : "down"}`}
                                disabled={index + direction < 0 || index + direction >= draft.sectionorder.length}
                                onClick={() => {
                                    const order = [...draft.sectionorder];
                                    [order[index], order[index + direction]] = [order[index + direction], order[index]];
                                    save(update({ sectionorder: order }));
                                }}
                            >
                                {direction < 0 ? "↑" : "↓"}
                            </button>
                        ))}
                    </div>
                ))}
            </fieldset>
            <button
                type="button"
                disabled={pending}
                className="cursor-pointer rounded-md border border-border px-3 py-2 text-sm"
                onClick={() => save(update(normalizeChatAppearance()))}
            >
                Restore chat layout defaults
            </button>
            {error && (
                <div role="alert" className="text-sm text-red-500">
                    {error}{" "}
                    <button className="cursor-pointer underline" onClick={() => save()}>
                        Retry
                    </button>
                </div>
            )}
            <p role="status" className="text-sm text-muted-foreground">
                {pending ? "Saving…" : "Layout changes apply when you release a slider."}
            </p>
        </section>
    );
}
