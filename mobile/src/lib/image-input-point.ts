export function imageInputPoint({
    bounds,
    naturalWidth,
    naturalHeight,
    width,
    height,
    clientX,
    clientY,
}: {
    bounds: { left: number; top: number; width: number; height: number };
    naturalWidth: number;
    naturalHeight: number;
    width: number;
    height: number;
    clientX: number;
    clientY: number;
}): { x: number; y: number } | undefined {
    if (
        ![naturalWidth, naturalHeight, width, height, bounds.width, bounds.height].every(
            (value) => Number.isFinite(value) && value > 0
        )
    )
        return;
    const scale = Math.min(bounds.width / naturalWidth, bounds.height / naturalHeight);
    const drawnWidth = naturalWidth * scale,
        drawnHeight = naturalHeight * scale;
    const x = clientX - bounds.left - (bounds.width - drawnWidth) / 2;
    const y = clientY - bounds.top - (bounds.height - drawnHeight) / 2;
    if (x < 0 || y < 0 || x >= drawnWidth || y >= drawnHeight) return;
    return {
        x: Math.min(width - 1, Math.floor((x / drawnWidth) * width)),
        y: Math.min(height - 1, Math.floor((y / drawnHeight) * height)),
    };
}
