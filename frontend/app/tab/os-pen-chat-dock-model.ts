// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import {
    resolveWorkbenchSection,
    workbenchSectionInfo,
    type WorkbenchSection,
} from "@/app/view/workbench/workbench-sections";

const PenChatDockApps = ["browser", "terminal", "files", "sandbox", "android", "iphone", "workbench", "blend"] as const;

export type PenMobileSelection = { platform: "android" | "iphone"; targetId?: string; name?: string };

export const PenChatDockMeta = "os:chatdock";
export type PenChatDockApp = (typeof PenChatDockApps)[number];
export type PenChatDockTab = {
    id: string;
    app: PenChatDockApp | "widget";
    title?: string;
    section?: WorkbenchSection;
    url?: string;
    partition?: string;
    path?: string;
    canvas?: boolean;
    mobilePreview?: "iphone" | "android";
};

export function getPenChatDockTitle(app: PenChatDockApp, meta: MetaType & { "web:title"?: string }) {
    if (app === "workbench") return workbenchSectionInfo(meta["workbench:section"]).title;
    if (app === "blend") return String(meta["frame:title"] || meta["blender:title"] || "Blend");
    if (app === "browser") return meta["web:title"]?.trim() || meta.url;
    if (app === "files") return meta.file?.split("/").filter(Boolean).at(-1);
    return String(meta["frame:title"] ?? "").trim() || undefined;
}

export function matchesPenChatDockApp(tab: PenChatDockTab, app: PenChatDockApp, input?: string) {
    return (
        tab.app === app &&
        (app !== "workbench" || resolveWorkbenchSection(tab.section) === resolveWorkbenchSection(input))
    );
}

export function isPenChatDockApp(value: unknown): value is PenChatDockApp {
    return PenChatDockApps.some((app) => app === value);
}

export function getMobilePreviewPlatform(value: unknown): PenMobileSelection["platform"] | undefined {
    if (typeof value !== "string") return;
    try {
        const url = new URL(value);
        if (
            url.protocol !== "http:" ||
            !["localhost", "127.0.0.1"].includes(url.hostname) ||
            url.username ||
            url.password ||
            url.pathname !== "/"
        )
            return;
        if (url.port === "3200") return "iphone";
        if (url.port === "3201") return "android";
    } catch {
        return;
    }
}
