// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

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
    zoom: number
) {
    const lip = Math.min(inset, width / 4, height / 4);
    const bottom = height - lip;
    const edge = width - lip;
    const top = Math.min(52, height / 3);
    const radius = Math.min(13, (edge - lip) / 2);
    const cutout =
        right - left > 80 && left > lip + radius && right < edge - radius
            ? `H${left - 18} Q${left} ${top} ${left} ${top - 18} Q${left} 13 ${left + 22} 13 H${right - 22} Q${right} 13 ${right} ${top - 18} Q${right} ${top} ${right + 18} ${top}`
            : "";
    const bump =
        zoom > 0 && width > 400
            ? `V${bottom - 36} H${Math.max(lip + 50, edge - zoom)} q-20 0 -20 20 q0 16 -20 16`
            : `V${bottom - radius} Q${edge} ${bottom} ${edge - radius} ${bottom}`;
    return `M0 0H${width}V${height}H0Z M${lip + radius} ${top} ${cutout} H${edge - radius} Q${edge} ${top} ${edge} ${top + radius} ${bump} H${lip + radius} Q${lip} ${bottom} ${lip} ${bottom - radius} V${top + radius} Q${lip} ${top} ${lip + radius} ${top}Z`;
}
