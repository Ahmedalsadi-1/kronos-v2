// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { Scene3dDocument } from "@/types/scene3d";
import { makeScene3dDemo } from "@/util/scene3d";
import { Scene3dEditor } from "@/view/preview/scene3d-editor";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Scene3dPreview() {
    const [doc, setDoc] = useState<Scene3dDocument>(makeScene3dDemo);
    const [saved, setSaved] = useState("Component preview");
    return (
        <Scene3dEditor
            presentation={new URLSearchParams(location.search).has("canvas") ? "canvas" : "editor"}
            allowGeneration={false}
            document={doc}
            onChange={(d) => {
                setDoc(d);
                setSaved("Unsaved preview edits");
            }}
            resolveModel={(p) => p}
            saved={saved}
            onSave={async () => {
                localStorage.setItem("kronos-3d-preview", JSON.stringify(doc));
                setSaved("Saved in this browser");
            }}
            onExport={async (bytes, blend) => {
                if (blend) {
                    setSaved("Open this project in the desktop to send to Blend.");
                    return;
                }
                const url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
                const link = document.createElement("a");
                link.href = url;
                link.download = "arc-lamp.glb";
                link.click();
                URL.revokeObjectURL(url);
                setSaved("GLB downloaded");
            }}
        />
    );
}
createRoot(document.getElementById("root")).render(<Scene3dPreview />);
