// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export type SessionsSidebarMode = "closed" | "expanded" | "compact";

export function resolveSessionsSidebarResize(width: number, viewport: number, compactWidth: number) {
    const compact = Number.isFinite(width) && width < clampSessionsSidebarWidth(0, viewport);
    return { compact, width: compact ? compactWidth : clampSessionsSidebarWidth(width, viewport) };
}

export function clampSessionsSidebarWidth(width: number, viewport: number) {
    const max = Math.min(320, Math.max(100, viewport * 0.28));
    return Math.max(Math.min(140, max), Math.min(max, Number.isFinite(width) ? width : 200));
}
