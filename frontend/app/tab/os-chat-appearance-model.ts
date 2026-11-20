// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export const ChatLayoutRanges = {
    topheight: { label: "Top bar height", min: 32, max: 64, value: 44, unit: "px" },
    inset: { label: "Frame thickness", min: 0, max: 24, value: 9, unit: "px" },
    radius: { label: "Panel corner radius", min: 0, max: 32, value: 20, unit: "px" },
    opacity: { label: "Frame opacity", min: 20, max: 100, value: 85, unit: "%" },
    sidebarwidth: { label: "Expanded sidebar width", min: 140, max: 320, value: 200, unit: "px" },
    compactwidth: { label: "Icon rail width", min: 38, max: 80, value: 38, unit: "px" },
    fontsize: { label: "Sidebar text size", min: 11, max: 18, value: 13, unit: "px" },
    iconsize: { label: "Sidebar icon size", min: 14, max: 24, value: 16, unit: "px" },
    rowheight: { label: "Sidebar row height", min: 30, max: 52, value: 34, unit: "px" },
    padding: { label: "Sidebar horizontal padding", min: 4, max: 20, value: 12, unit: "px" },
    sectiongap: { label: "Space between sidebar sections", min: 0, max: 28, value: 8, unit: "px" },
    chatwidth: { label: "Chat share beside media", min: 22, max: 60, value: 28, unit: "%" },
    motionduration: { label: "Layout animation duration", min: 0, max: 350, value: 200, unit: "ms" },
} as const;
export const ChatSidebarSections = ["search", "tools", "apps", "history"] as const;
export type ChatSidebarSection = (typeof ChatSidebarSections)[number];
export type ChatLayoutNumber = keyof typeof ChatLayoutRanges;
export type ChatAppearance = Record<ChatLayoutNumber, number> & {
    sectionorder: ChatSidebarSection[];
    hiddensections: ChatSidebarSection[];
    controlsposition: "header" | "sidebar";
};

export function normalizeChatAppearance(input: Partial<ChatAppearance> = {}): ChatAppearance {
    const numbers = Object.fromEntries(
        Object.entries(ChatLayoutRanges).map(([key, range]) => {
            const value = input?.[key];
            return [
                key,
                typeof value === "number" && Number.isFinite(value)
                    ? Math.round(Math.max(range.min, Math.min(range.max, value)))
                    : range.value,
            ];
        })
    ) as Record<ChatLayoutNumber, number>;
    const valid = (values: unknown): ChatSidebarSection[] =>
        Array.isArray(values)
            ? [...new Set(values.filter((value): value is ChatSidebarSection => ChatSidebarSections.includes(value)))]
            : [];
    return {
        ...numbers,
        sectionorder: [...new Set([...valid(input?.sectionorder), ...ChatSidebarSections])],
        hiddensections: valid(input?.hiddensections),
        controlsposition: input?.controlsposition === "sidebar" ? "sidebar" : "header",
    };
}
