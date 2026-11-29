// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

import type { BlenderObject, BlenderWorkspaceRequest } from "@/types/blender";
import { useState } from "react";
import { BlenderCatalogBrowser } from "./blender-catalog";

type Run = (operation: BlenderWorkspaceRequest["operation"], payload: Record<string, unknown>) => Promise<void>;
type EditTool = {
    label: string;
    shortLabel?: string;
    id: string;
    properties?: Record<string, unknown>;
    mesh?: boolean;
};
const ObjectTools: EditTool[] = [
    { label: "Duplicate", id: "object.duplicate" },
    { label: "Shade smooth", id: "object.shade_smooth", mesh: true },
    { label: "Shade flat", id: "object.shade_flat", mesh: true },
    {
        label: "Apply rotation / scale",
        shortLabel: "Apply R / S",
        mesh: true,
        id: "object.transform_apply",
        properties: { location: false, rotation: true, scale: true },
    },
    {
        label: "Origin to geometry",
        shortLabel: "Center origin",
        mesh: true,
        id: "object.origin_set",
        properties: { type: "ORIGIN_GEOMETRY", center: "MEDIAN" },
    },
];
const MeshTools: EditTool[] = [
    { label: "Select all", id: "mesh.select_all", properties: { action: "SELECT" } },
    { label: "Subdivide", id: "mesh.subdivide", properties: { number_cuts: 1 } },
    { label: "Bevel", id: "mesh.bevel", properties: { offset: 0.1, segments: 3 } },
    { label: "Inset faces", id: "mesh.inset", properties: { thickness: 0.1 } },
    { label: "Triangulate", id: "mesh.quads_convert_to_tris" },
    { label: "Tris to quads", id: "mesh.tris_convert_to_quads" },
];
const Primitives = [
    ["mesh.primitive_cube_add", "Cube"],
    ["mesh.primitive_uv_sphere_add", "Sphere"],
    ["mesh.primitive_plane_add", "Plane"],
    ["mesh.primitive_cylinder_add", "Cylinder"],
    ["mesh.primitive_cone_add", "Cone"],
    ["mesh.primitive_torus_add", "Torus"],
    ["object.camera_add", "Camera"],
] as const;

function MaterialTools({
    object,
    busy,
    run,
    sceneName,
    sessionId,
}: {
    object: BlenderObject;
    busy: boolean;
    run: Run;
    sceneName: string;
    sessionId: string;
}) {
    const material = object?.geometry?.materials?.[0];
    const [color, setColor] = useState(
        "#" +
            (material?.color?.slice(0, 3) ?? [0.8, 0.8, 0.8])
                .map((channel) =>
                    Math.round(Math.max(0, Math.min(1, channel)) * 255)
                        .toString(16)
                        .padStart(2, "0")
                )
                .join("")
    );
    const [roughness, setRoughness] = useState(material?.roughness ?? 0.5);
    const [metalness, setMetalness] = useState(material?.metalness ?? 0);
    return (
        <form
            className="blender-layer-fields"
            onSubmit={(event) => {
                event.preventDefault();
                void run("scene_edit", {
                    sessionId,
                    sceneName,
                    objectId: object.id,
                    name: object.name,
                    action: "material",
                    color: [1, 3, 5]
                        .map((index) => parseInt(color.slice(index, index + 2), 16) / 255)
                        .concat(material?.color?.[3] ?? 1),
                    roughness,
                    metalness,
                });
            }}
        >
            <label>
                <span>Base color</span>
                <input
                    type="color"
                    aria-label="Material base color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    disabled={busy || !material}
                />
            </label>
            <label>
                <span>Roughness</span>
                <input
                    type="number"
                    aria-label="Material roughness"
                    min="0"
                    max="1"
                    step="0.05"
                    value={roughness}
                    onChange={(e) => setRoughness(Number(e.target.value))}
                    disabled={busy || !material}
                />
            </label>
            <label>
                <span>Metallic</span>
                <input
                    type="number"
                    aria-label="Material metallic"
                    min="0"
                    max="1"
                    step="0.05"
                    value={metalness}
                    onChange={(e) => setMetalness(Number(e.target.value))}
                    disabled={busy || !material}
                />
            </label>
            <button disabled={busy || !material}>Apply material</button>
            {!material && <p className="blender-tool-hint">Select a mesh with a material to edit its surface.</p>}
        </form>
    );
}

export function BlendEditTools({
    object,
    mode,
    busy,
    run,
    windowId,
    areaId,
    sceneName,
    sessionId,
}: {
    object?: BlenderObject;
    mode?: string;
    busy: boolean;
    run: Run;
    windowId?: string;
    areaId?: string;
    sceneName?: string;
    sessionId?: string;
}) {
    const [category, setCategory] = useState("search");
    const [primitive, setPrimitive] = useState<string>(Primitives[0][0]);
    const editing = mode?.startsWith("EDIT");
    const ready = !!windowId && !!areaId;
    const mesh = object?.type === "MESH" && !object.instance;
    const operator = (tool: EditTool) =>
        run("invoke_operator", { id: tool.id, properties: tool.properties ?? {}, invoke: false });
    return (
        <div
            className="blend-edit-tools"
            aria-label="Blend editing tools"
            data-library-open={category === "search" ? "" : undefined}
        >
            <div className="blender-tool-category">
                <label>
                    <span>Actions</span>
                    <select
                        aria-label="Blend editing category"
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                    >
                        <option value="object">Objects</option>
                        <option value="mesh">Mesh</option>
                        <option value="material">Materials</option>
                        <option value="lighting">Lighting</option>
                        <option value="search">Full Blend library</option>
                        <option value="generate">Generate 3D</option>
                    </select>
                </label>
                {category !== "search" && (
                    <button
                        className="blender-library-shortcut"
                        aria-pressed={category === "search"}
                        onClick={() => setCategory(category === "search" ? "object" : "search")}
                    >
                        Full library
                    </button>
                )}
                {mesh && category === "mesh" && (
                    <button
                        disabled={busy || !ready}
                        onClick={() => void run("set_mode", { mode: editing ? "OBJECT" : "EDIT" })}
                    >
                        {editing ? "Object mode" : "Edit mesh"}
                    </button>
                )}
            </div>
            {category === "object" && (
                <>
                    <div className="blender-tool-add">
                        <select
                            aria-label="New Blend object"
                            value={primitive}
                            onChange={(e) => setPrimitive(e.target.value)}
                        >
                            {Primitives.map(([id, label]) => (
                                <option key={id} value={id}>
                                    {label}
                                </option>
                            ))}
                        </select>
                        <button
                            disabled={busy || !ready || editing}
                            onClick={() => void operator({ id: primitive, label: "Add" })}
                        >
                            Add object
                        </button>
                    </div>
                    <div className="blender-tool-grid">
                        {ObjectTools.filter((tool) => !tool.mesh || mesh).map((tool) => (
                            <button
                                key={tool.id}
                                title={tool.label}
                                aria-label={tool.label}
                                disabled={
                                    busy || !ready || !object || object.instance || editing || (tool.mesh && !mesh)
                                }
                                onClick={() => void operator(tool)}
                            >
                                {tool.shortLabel ?? tool.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
            {category === "mesh" && (
                <>
                    <p className="blender-tool-hint">
                        {!mesh
                            ? "Select a mesh to edit."
                            : !editing
                              ? "Enter Edit mesh to use modeling tools."
                              : "Use Select all to work on the whole mesh."}
                    </p>
                    <div className="blender-tool-grid">
                        {MeshTools.map((tool) => (
                            <button
                                key={tool.id}
                                title={tool.label}
                                aria-label={tool.label}
                                disabled={busy || !ready || !mesh || !editing}
                                onClick={() => void operator(tool)}
                            >
                                {tool.shortLabel ?? tool.label}
                            </button>
                        ))}
                    </div>
                </>
            )}
            {category === "material" && (
                <MaterialTools
                    key={object?.id ?? "none"}
                    object={object}
                    busy={busy || !ready}
                    run={run}
                    sceneName={sceneName}
                    sessionId={sessionId}
                />
            )}
            {category === "lighting" && (
                <>
                    <p className="blender-tool-hint">Add a light to the current scene.</p>
                    <div className="blender-tool-grid">
                        {["POINT", "AREA", "SUN", "SPOT"].map((type) => (
                            <button
                                key={type}
                                disabled={busy || !ready || editing}
                                onClick={() =>
                                    void operator({ id: "object.light_add", label: type, properties: { type } })
                                }
                            >
                                {type[0] + type.slice(1).toLowerCase()} light
                            </button>
                        ))}
                    </div>
                </>
            )}
            {category === "search" && ready && (
                <BlenderCatalogBrowser
                    windowId={windowId}
                    areaId={areaId}
                    embedded
                    onActionComplete={() => run("state", {})}
                />
            )}
        </div>
    );
}
