// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export function isBlenderCanvasSurface(meta: Record<string, unknown>): boolean {
    return (
        meta?.view === "blenderproject" &&
        meta["blender:canvas"] !== false &&
        !meta["blender:surface"] &&
        !meta["blender:areaid"] &&
        !meta["blender:windowid"] &&
        !meta["blender:catalogkind"]
    );
}
