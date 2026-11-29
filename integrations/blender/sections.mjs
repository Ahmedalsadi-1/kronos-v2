// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export async function resolveSection(call, payload, bindings) {
  const descriptor = payload.descriptor;
  if (!descriptor || typeof descriptor !== "object" || Array.isArray(descriptor)) return payload;
  const state = await call("state");
  const existing = bindings.get(payload.sectionId) || payload;
  let window = state.windows.find((window) => window.id === existing.windowId);
  let area = window?.areas.find((area) => area.id === existing.areaId);
  if (!window) window = state.windows.find((window) => window.workspace === descriptor.workspace) ?? state.windows[0];
  if (!window) throw new Error("Blender has no project window available.");
  if (descriptor.editorType && !area) {
    const matches = window.areas.filter(
      (area) => area.type === descriptor.editorType && (!descriptor.uiType || area.uiType === descriptor.uiType)
    );
    if (matches.length === 1) area = matches[0];
    else {
      if (!state.editors.some((editor) => editor.id === descriptor.editorType))
        throw new Error("The saved Blender editor is unavailable in this version.");
      const before = new Set(state.windows.map((window) => window.id));
      const source = window.areas.find((area) => area.type === "VIEW_3D") ?? window.areas[0];
      if (!source) throw new Error("Blender has no source editor for this section.");
      const detached = await call("detach", { windowId: window.id, areaId: source.id });
      window = detached.windows.find((window) => !before.has(window.id));
      if (!window?.areas[0]) throw new Error("Blender could not restore this editor section.");
      const changed = await call("set_editor", {
        windowId: window.id,
        areaId: window.areas[0].id,
        type: descriptor.editorType,
        uiType: descriptor.uiType || descriptor.editorType,
      });
      window = changed.windows.find((current) => current.id === window.id);
      area = window.areas[0];
    }
  }
  let regionId = existing.regionId;
  if (descriptor.regionType && area) {
    const region = area.regions.find(
      (region) => region.type === descriptor.regionType && region.width > 1 && region.height > 1
    );
    if (!region) throw new Error("The native Blender region is hidden. Enable it in Blender controls.");
    regionId = region.id;
  }
  const target = { windowId: window.id, areaId: area?.id, regionId };
  if (payload.sectionId) bindings.set(payload.sectionId, target);
  return { ...payload, ...target };
}
