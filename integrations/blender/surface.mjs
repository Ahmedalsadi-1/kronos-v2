// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export function selectNativeSurface(state, payload) {
  const candidates = state.windows.filter((window) => {
    if (payload.windowId != null) return window.id === payload.windowId;
    if (payload.areaId) return window.areas.some((area) => area.id === payload.areaId);
    if (payload.regionId) return window.globalRegions?.some((region) => region.id === payload.regionId) ||
      window.areas.some((area) => area.regions.some((region) => region.id === payload.regionId));
    return true;
  });
  const window = candidates.length === 1 ? candidates[0] : undefined;
  if (!window?.nativeWindowId) throw new Error("Blender's exact native window is unavailable. Refresh the workspace.");
  let bounds = { x: 0, y: 0, width: window.width, height: window.height };
  if (payload.scope !== "window" && payload.target !== "window") {
    if (payload.areaId) {
      const area = window.areas.find((area) => area.id === payload.areaId);
      if (!area) throw new Error("The Blender editor no longer exists.");
      bounds = area;
      if (payload.regionId) {
        bounds = area.regions.find((region) => region.id === payload.regionId);
        if (!bounds) throw new Error("The Blender region no longer exists.");
      }
    } else if (payload.regionId) {
      bounds = window.globalRegions?.find((region) => region.id === payload.regionId);
      if (!bounds) throw new Error("The global Blender region no longer exists.");
    }
  }
  const { x, y, width, height } = bounds;
  return { window, crop: { x, y, width, height } };
}

export function nativeTabletPayload(state, payload) {
  for (const axis of ["x", "y"]) {
    if (typeof payload[axis] !== "number" || !Number.isFinite(payload[axis]) || payload[axis] < 0 || payload[axis] > 1)
      throw new Error("Tablet coordinates must be normalized between zero and one.");
  }
  const { window, crop } = selectNativeSurface(state, payload);
  return {
    ...payload,
    windowId: window.nativeWindowId,
    contentWidth: window.width,
    contentHeight: window.height,
    x: crop.x + Math.round(payload.x * Math.max(0, crop.width - 1)),
    y: crop.y + Math.round((1 - payload.y) * Math.max(0, crop.height - 1)),
  };
}
