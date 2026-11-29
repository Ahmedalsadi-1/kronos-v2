// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { Scene3dDocument, Scene3dNode } from "@/types/scene3d";

export const Scene3dKinds = ["box", "sphere", "cylinder", "torus", "plane", "model", "mesh"] as const;
export const isScene3dPath = (path: string) => /\.kronos3d\.json$/i.test(path ?? "");
const ColorPattern = /^#[\da-f]{6}$/i;

export function validateScene3d(value: unknown): Scene3dDocument {
    const d = value as Scene3dDocument;
    const fail = () => {
        throw new Error("Invalid KronOS scene document.");
    };
    const number = (v: unknown, min: number, max: number) =>
        typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
    const text = (v: unknown, max = 256) => typeof v === "string" && v.length > 0 && v.length <= max;
    if (!d || d.format !== "kronos-scene-v1" || !text(d.name) || !Array.isArray(d.nodes) || d.nodes.length > 500)
        fail();
    if (
        !d.environment ||
        !ColorPattern.test(d.environment.background) ||
        !number(d.environment.exposure, 0.05, 5) ||
        !number(d.environment.light, 0, 10) ||
        typeof d.environment.grid !== "boolean" ||
        !number(d.duration, 1, 600)
    )
        fail();
    const ids = new Set<string>();
    for (const n of d.nodes) {
        if (
            !n ||
            !text(n.id, 128) ||
            ids.has(n.id) ||
            !text(n.name) ||
            !Scene3dKinds.includes(n.kind) ||
            typeof n.visible !== "boolean"
        )
            fail();
        ids.add(n.id);
        for (const v of [n.position, n.rotation, n.scale])
            if (!Array.isArray(v) || v.length !== 3 || !v.every((x) => number(x, -100000, 100000))) fail();
        if (n.scale.some((x) => Math.abs(x) < 0.0001)) fail();
        if (
            n.dimensions &&
            (!Array.isArray(n.dimensions) ||
                n.dimensions.length > 4 ||
                !n.dimensions.every((x) => number(x, 0.0001, 10000)))
        )
            fail();
        if (
            n.kind === "model" &&
            (!text(n.modelPath, 4096) || !/\.glb$/i.test(n.modelPath) || !/^(?:\/|[A-Za-z]:[\\/])/.test(n.modelPath))
        )
            fail();
        if (n.kind === "mesh") {
            const g = n.geometry;
            if (
                !g ||
                !Array.isArray(g.positions) ||
                !Array.isArray(g.indices) ||
                g.positions.length < 9 ||
                g.positions.length > 600000 ||
                g.positions.length % 3 ||
                g.indices.length > 600000 ||
                g.indices.length % 3 ||
                !g.positions.every((x) => number(x, -100000, 100000)) ||
                !g.indices.every((x) => Number.isInteger(x) && x >= 0 && x < g.positions.length / 3)
            )
                fail();
        }
        if (n.kind !== "mesh" && n.geometry != null) fail();
        if (
            n.material &&
            (!ColorPattern.test(n.material.color) ||
                ![n.material.roughness, n.material.metalness, n.material.opacity].every((x) => number(x, 0, 1)))
        )
            fail();
        if (n.spin != null && !number(n.spin, -10, 10)) fail();
        if (
            n.provenance != null &&
            (typeof n.provenance !== "object" ||
                !["Tripo", "Blend"].includes(n.provenance.provider) ||
                (n.provenance.taskId != null &&
                    (typeof n.provenance.taskId !== "string" || !/^[\w-]{1,128}$/.test(n.provenance.taskId))))
        )
            fail();
    }
    return JSON.parse(JSON.stringify(d));
}

export function makeScene3dNode(kind: Scene3dNode["kind"], id: string = crypto.randomUUID()): Scene3dNode {
    return {
        id,
        name: kind[0].toUpperCase() + kind.slice(1),
        kind,
        position: [0, 0.5, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        visible: true,
        material: { color: "#c6b69e", roughness: 0.45, metalness: 0, opacity: 1 },
    };
}

export function makeScene3dDemo(): Scene3dDocument {
    const node = (
        id: string,
        kind: Scene3dNode["kind"],
        position: Scene3dNode["position"],
        dimensions: number[],
        color: string
    ): Scene3dNode => ({
        ...makeScene3dNode(kind, id),
        name: id,
        position,
        dimensions,
        material: { color, roughness: 0.36, metalness: 0.15, opacity: 1 },
    });
    return {
        format: "kronos-scene-v1",
        name: "Arc lamp",
        duration: 12,
        environment: { background: "#202323", exposure: 1.1, light: 2.8, grid: true },
        nodes: [
            node("Travertine base", "cylinder", [0, 0.12, 0], [0.55, 0.55, 0.24], "#c6b69e"),
            node("Brass stem", "cylinder", [0, 1.18, 0], [0.035, 0.035, 2.1], "#b69b67"),
            { ...node("Ceramic shade", "sphere", [0, 2.25, 0], [0.62], "#d85c3e"), scale: [1, 0.48, 1] },
            node("Diffuser", "cylinder", [0, 2.22, 0], [0.58, 0.58, 0.035], "#fff4d8"),
        ],
    };
}
