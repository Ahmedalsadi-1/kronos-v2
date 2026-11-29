// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import { RpcApi } from "@/app/store/wshclientapi";
import { TabRpcClient } from "@/app/store/wshrpcutil";
import { getApi } from "@/store/global";
import { lazy, Suspense, useEffect, useRef, useState } from "react";

const ScenePreview = lazy(() =>
    import("@/view/preview/scene3d-file").then((module) => ({ default: module.Scene3dFilePreview }))
);

export function ProceduralBlend({ blockId, path }: { blockId: string; path: string }) {
    const creation = useRef<Promise<string>>(null);
    const [error, setError] = useState("");
    useEffect(() => {
        if (path) return;
        let cancelled = false;
        creation.current ??= getApi()
            .scene3dWorkspace({ operation: "create", payload: {} })
            .then(async (value) => {
                const result = value as { path: string };
                await RpcApi.SetMetaCommand(TabRpcClient, {
                    oref: `block:${blockId}`,
                    meta: { "scene3d:path": result.path } as MetaType,
                });
                return result.path;
            });
        void creation.current.catch((error) => {
            if (!cancelled) setError(String(error.message || error));
        });
        return () => {
            cancelled = true;
        };
    }, [blockId, path]);
    if (error) return <p role="alert">{error}</p>;
    if (!path) return <p role="status">Creating procedural scene…</p>;
    return (
        <Suspense fallback={<p role="status">Opening procedural scene…</p>}>
            <ScenePreview key={path} path={path} local presentation="canvas" />
        </Suspense>
    );
}
