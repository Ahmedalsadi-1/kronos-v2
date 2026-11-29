// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type Scene3dVector = [number, number, number];
export type Scene3dNode = {
    id: string;
    name: string;
    kind: "box" | "sphere" | "cylinder" | "torus" | "plane" | "model" | "mesh";
    position: Scene3dVector;
    rotation: Scene3dVector;
    scale: Scene3dVector;
    visible: boolean;
    dimensions?: number[];
    modelPath?: string;
    geometry?: { positions: number[]; indices: number[] };
    material?: { color: string; roughness: number; metalness: number; opacity: number };
    spin?: number;
    provenance?: { provider: "Tripo" | "Blend"; taskId?: string };
};
export type Scene3dDocument = {
    format: "kronos-scene-v1";
    name: string;
    nodes: Scene3dNode[];
    environment: { background: string; exposure: number; light: number; grid: boolean };
    duration: number;
};
export type Scene3dRequest = { operation: string; payload?: Record<string, unknown> };
export type Scene3dFile = { document: Scene3dDocument; revision: string };
