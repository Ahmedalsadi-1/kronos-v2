// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0

export type BlenderArea = {
    id: string;
    type: string;
    uiType: string;
    x: number;
    y: number;
    width: number;
    height: number;
    regions?: BlenderRegion[];
    settings?: BlenderSetting[];
    subsettings?: Record<string, BlenderSetting[]>;
};
export type BlenderSetting = {
    id: string;
    label: string;
    type: string;
    value: unknown;
    choices: { id: string; label: string }[];
    enumFlag: boolean;
};
export type BlenderRegion = { id: string; type: string; x: number; y: number; width: number; height: number };
export type BlenderWindow = {
    id: string;
    width: number;
    height: number;
    nativeWindowId?: number;
    workspace: string;
    scene: string;
    areas: BlenderArea[];
    globalRegions?: BlenderRegion[];
};
export type BlenderState = {
    version: string;
    filepath: string;
    scenes: string[];
    editors: { id: string; label: string }[];
    editorVariants?: { type: string; uiType: string; label: string }[];
    windows: BlenderWindow[];
    workspaces?: string[];
    modes?: { id: string; label: string }[];
    mode?: string;
    sessionId?: string;
};
export type BlenderWorkspaceRequest = {
    operation:
        | "start"
        | "focus"
        | "status"
        | "run_python"
        | "state"
        | "scene"
        | "select_object"
        | "transform_object"
        | "scene_edit"
        | "animation"
        | "embedded"
        | "refresh_ui"
        | "frame"
        | "input"
        | "set_editor"
        | "detach"
        | "stop"
        | "resolve_section"
        | "native_windows"
        | "catalog"
        | "set_mode"
        | "set_workspace"
        | "set_scene"
        | "set_space"
        | "set_ui_property"
        | "set_tool"
        | "open_ui"
        | "native_menu"
        | "invoke_operator"
        | "resize";
    payload?: Record<string, unknown>;
};
export type BlenderFrame = {
    dataUrl: string;
    width: number;
    height: number;
    capture: "editor-snapshot" | "native-window";
    transientPopups: boolean;
    target?: { windowId: string; areaId?: string; regionId?: string };
};

export type BlenderCatalogKind = "operators" | "panels" | "menus" | "uilists" | "tools" | "native_menus";
export type BlenderCatalogEntry = {
    id: string;
    label?: string;
    name?: string;
    description?: string;
    spaceType?: string;
    regionType?: string;
    context?: string;
    mode?: string;
    [key: string]: unknown;
};
export type BlenderCatalog = {
    kind: BlenderCatalogKind;
    total: number;
    offset: number;
    items: BlenderCatalogEntry[];
    [key: string]: unknown;
};

export type BlenderMesh = {
    primitive?: "triangles" | "lines" | "points";
    positions: number[];
    normals: number[];
    indices: number[];
    lineIndices?: number[];
    materialIndices?: number[];
    materials: { color: number[]; roughness: number; metalness: number }[];
};
export type BlenderObject = {
    instance?: boolean;
    sourceObjectId?: string;
    id: string;
    name: string;
    type: string;
    matrixWorld: number[];
    visible: boolean;
    selected: boolean;
    geometryRevision?: string;
    geometry?: BlenderMesh;
    geometryStatus?: string;
    light?: { type: string; color: number[]; energy: number };
    camera?: Record<string, unknown>;
};
export type BlenderSceneSnapshot = {
    sessionId: string;
    revision: string;
    sceneName: string;
    activeObjectId?: string;
    objects: BlenderObject[];
    limits?: Record<string, number>;
    animation?: BlenderAnimation;
    editorState?: Record<string, unknown>;
    timelineComments?: {
        id: string;
        time: number;
        frame: number;
        text: string;
        x: number;
        y: number;
        trackId?: string;
        clipId?: string;
    }[];
};

export type BlenderAnimation = {
    cameraId?: string;
    frame: number;
    start: number;
    end: number;
    fps: number;
    playing: boolean;
    tracks: { objectId: string; name: string; action: string; frames: number[] }[];
};
