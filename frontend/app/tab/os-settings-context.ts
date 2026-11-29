// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export function settingsSectionForSurface({
    canvas,
    app,
    section,
}: {
    canvas: boolean;
    app?: string;
    section?: string;
}): string {
    if (canvas) return "canvas";
    if (app === "workbench" && (section === "mail" || section === "calendar")) return section;
    if (app === "browser") return "browser";
    if (app === "sandbox" || app === "android" || app === "iphone") return "computers";
    if (app === "terminal" || app === "files") return "widgets";
    return "config:chat";
}
