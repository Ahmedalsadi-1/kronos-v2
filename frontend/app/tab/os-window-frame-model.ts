// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export const WindowFrameTop = 44;

export function normalizeWindowFrame(enabled?: boolean, opacity?: number, inset?: number, transparency?: boolean) {
    return {
        enabled: enabled ?? true,
        opacity: Number.isFinite(opacity) ? Math.max(0, Math.min(100, opacity)) : 85,
        inset: Number.isFinite(inset) ? Math.max(0, Math.min(24, inset)) : 9,
        transparency: transparency ?? true,
    };
}

export function windowFramePath(
    width: number,
    height: number,
    inset: number,
    left: number,
    right: number,
    zoom: number,
    contentLeft = inset,
    split?: number,
    topHeight = WindowFrameTop,
    cornerRadius = 20
) {
    const lip = Math.min(inset, width / 4, height / 4);
    const bottom = height - lip;
    const edge = width - lip;
    const top = Math.min(topHeight, height / 3);
    const radius = Math.min(cornerRadius, (edge - lip) / 2, Math.max(0, (bottom - top) / 2));
    const start = Math.max(lip, Math.min(edge - radius * 2, contentLeft));
    if (split != null && split > start + radius * 2 && split < edge - radius * 2) {
        return `M0 0H${width}V${height}H0Z ${roundedSurface(start, top, split - lip, bottom, radius)} ${roundedSurface(split, top, edge, bottom, radius)}`;
    }
    const cutout =
        right - left > 80 && left > lip + radius && right < edge - radius
            ? `H${left - 18} Q${left} ${top} ${left} ${top - 12} Q${left} 5 ${left + 18} 5 H${right - 18} Q${right} 5 ${right} ${top - 12} Q${right} ${top} ${right + 18} ${top}`
            : "";
    const bump =
        zoom > 0 && width > 400
            ? `V${bottom - 36} H${Math.max(lip + 50, edge - zoom)} q-20 0 -20 20 q0 16 -20 16`
            : `V${bottom - radius} Q${edge} ${bottom} ${edge - radius} ${bottom}`;
    return `M0 0H${width}V${height}H0Z M${start + radius} ${top} ${cutout} H${edge - radius} Q${edge} ${top} ${edge} ${top + radius} ${bump} H${start + radius} Q${start} ${bottom} ${start} ${bottom - radius} V${top + radius} Q${start} ${top} ${start + radius} ${top}Z`;
}

function roundedSurface(left: number, top: number, right: number, bottom: number, radius: number) {
    return `M${left + radius} ${top} H${right - radius} Q${right} ${top} ${right} ${top + radius} V${bottom - radius} Q${right} ${bottom} ${right - radius} ${bottom} H${left + radius} Q${left} ${bottom} ${left} ${bottom - radius} V${top + radius} Q${left} ${top} ${left + radius} ${top}Z`;
}
