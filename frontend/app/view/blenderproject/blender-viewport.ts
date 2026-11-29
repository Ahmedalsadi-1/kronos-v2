// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type BlenderViewportRect = { left: number; top: number; right: number; bottom: number };

export function expandBlenderViewport(
    width: number,
    height: number,
    projected: BlenderViewportRect,
    visible: BlenderViewportRect,
    padding = 48
) {
    const left = Math.floor(Math.max(visible.left, Math.min(0, projected.left - padding)));
    const top = Math.floor(Math.max(visible.top, Math.min(0, projected.top - padding)));
    const right = Math.ceil(Math.min(visible.right, Math.max(width, projected.right + padding)));
    const bottom = Math.ceil(Math.min(visible.bottom, Math.max(height, projected.bottom + padding)));
    return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
}

export function fitBlenderViewport(width: number, height: number, ratio = "auto") {
    width = Math.max(1, width);
    height = Math.max(1, height);
    const requested = Number(ratio);
    const aspect = ratio !== "auto" && Number.isFinite(requested) && requested > 0 ? requested : width / height;
    const renderWidth = Math.min(width, height * aspect);
    const renderHeight = renderWidth / aspect;
    return {
        width: renderWidth,
        height: renderHeight,
        left: (width - renderWidth) / 2,
        top: (height - renderHeight) / 2,
        aspect,
    };
}
