// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { createBlock, getApi } from "@/store/global";

export async function createScene3dFile() {
    const result = (await getApi().scene3dWorkspace({ operation: "create", payload: {} })) as { path: string };
    return result.path;
}

export async function openNewScene3d() {
    const scenePath = await createScene3dFile();
    await createBlock({
        meta: {
            view: "blenderproject",
            "scene3d:procedural": true,
            "scene3d:path": scenePath,
            "blender:title": "Blend · Procedural",
            "frame:title": "Blend · Procedural",
        } as MetaType,
    });
    return scenePath;
}
