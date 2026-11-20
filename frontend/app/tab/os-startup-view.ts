// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export type StartupView = "chat" | "new-tab" | "canvas";

export function normalizeStartupView(value: unknown): StartupView {
    return value === "chat" || value === "canvas" ? value : "new-tab";
}
