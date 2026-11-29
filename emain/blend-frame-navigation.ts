// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export function isBlendEditorFrameNavigation(input: {
    url: string;
    name: string;
    parentUrl: string;
    parentName: string;
    topUrl: string;
    parentIsTop: boolean;
}): boolean {
    try {
        const target = new URL(input.url),
            editor = new URL("./blend-editor/index.html", input.topUrl);
        const engine = new URL("./native.html", editor);
        const samePage = (a: URL, b: URL) =>
            a.protocol === b.protocol && a.host === b.host && a.pathname === b.pathname;
        const names = ["kronos-blend-editor", "kronos-blend-inspector"];
        if (input.parentIsTop && names.includes(input.name)) return samePage(target, editor);
        return (
            !input.parentIsTop &&
            names.includes(input.parentName) &&
            samePage(new URL(input.parentUrl), editor) &&
            samePage(target, engine)
        );
    } catch {
        return false;
    }
}
