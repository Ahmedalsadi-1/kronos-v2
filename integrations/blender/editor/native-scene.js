// Copyright 2026, KronOS.
// SPDX-License-Identifier: Apache-2.0
import * as T from "three";
import { mountProjectEditor } from "../../../output/kimi-offline-ui/sdk/package/dist/editor/index.js";
let host,
    asset,
    scene,
    objects = new Map(),
    snapshot,
    applying = false,
    signature = "",
    pending,
    latestSnapshot,
    receive,
    selection;
const pendingTransforms = new Set();
let playbackState = false;
const sceneSignature = (data) =>
    JSON.stringify([
        data.sessionId,
        data.sceneName,
        data.objects.map((object) => object.id),
        data.animation?.tracks.map((track) => [track.objectId, track.action, track.frames]),
        data.animation?.start,
        data.animation?.end,
        data.animation?.fps,
        data.animation?.cameraId,
    ]);
const send = (payload) =>
    parent.postMessage({ kind: "kimi-local-scene", payload }, location.origin === "null" ? "*" : location.origin);
const native = (payload) =>
    send({ type: "blend-native", sessionId: snapshot?.sessionId, sceneName: snapshot?.sceneName, ...payload });
window.sceneEditorBridge = {
    onCommand(fn) {
        receive = fn;
        return () => {};
    },
    post(payload) {
        if (payload.state) {
            const playback = payload.state.playback;
            if (playback && playback.playing !== playbackState) {
                playbackState = playback.playing;
                native({
                    action: "playback",
                    command: { action: playback.playing ? "play" : "pause", time: playback.time },
                });
            }
            const id = payload.state.selection?.id;
            if (id && id !== snapshot?.activeObjectId && id !== selection) {
                selection = id;
                native({ action: "select", objectId: id });
            }
        }
        send(payload);
    },
};
function geometry(data) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(data?.positions || [], 3));
    if (data?.indices?.length) g.setIndex(data.indices);
    else if (data?.lineIndices?.length) g.setIndex(data.lineIndices);
    if (data?.normals?.length) g.setAttribute("normal", new T.Float32BufferAttribute(data.normals, 3));
    else g.computeVertexNormals();
    if (data?.materialIndices?.length) {
        let start = 0,
            index = data.materialIndices[0];
        for (let face = 1; face <= data.materialIndices.length; face++) {
            if (data.materialIndices[face] === index) continue;
            g.addGroup(start * 3, (face - start) * 3, index);
            start = face;
            index = data.materialIndices[face];
        }
    }
    return g;
}
function material(data) {
    const m = data?.materials?.[0];
    return new T.MeshStandardMaterial({
        color: new T.Color().setRGB(...(m?.color.slice(0, 3) || [0.6, 0.62, 0.67])),
        roughness: m?.roughness ?? 0.6,
        metalness: m?.metalness ?? 0,
        side: T.DoubleSide,
    });
}
function apply(source, object) {
    object.matrix.fromArray(source.matrixWorld);
    object.matrix.decompose(object.position, object.quaternion, object.scale);
    object.visible = source.visible;
    object.updateMatrixWorld(true);
}
function edits() {
    if (applying || !snapshot) return;
    for (const source of snapshot.objects) {
        const object = objects.get(source.id);
        if (!object || source.instance) continue;
        object.updateMatrix();
        const changed = object.matrix.elements.some((v, i) => Math.abs(v - source.matrixWorld[i]) > 1e-5);
        if (changed || (!host.currentEditor.dragging && pendingTransforms.has(source.id))) {
            const commit = !host.currentEditor.dragging;
            if (commit) pendingTransforms.delete(source.id);
            else pendingTransforms.add(source.id);
            native({ action: "transform", objectId: source.id, matrix: object.matrix.toArray(), commit });
        }
        if (object.visible !== source.visible)
            native({ action: "visible", objectId: source.id, visible: object.visible });
        const m = source.geometry?.materials?.[0];
        if (m && object.material?.color) {
            const color = object.material.color.toArray();
            if (
                color.some((v, i) => Math.abs(v - m.color[i]) > 1e-5) ||
                Math.abs(object.material.roughness - m.roughness) > 1e-5 ||
                Math.abs(object.material.metalness - m.metalness) > 1e-5
            )
                native({
                    action: "material",
                    objectId: source.id,
                    color: [...color, m.color[3] ?? 1],
                    roughness: object.material.roughness,
                    metalness: object.material.metalness,
                });
        }
    }
}
async function mount(data) {
    applying = true;
    await host?.dispose();
    objects = new Map();
    signature = sceneSignature(data);
    snapshot = data;
    host = await mountProjectEditor({
        container: document.getElementById("scene"),
        persistence: {
            load: async (baseline) => {
                const saved = data.editorState;
                let edits = saved?.edits ? structuredClone(saved.edits) : null;
                if (edits) {
                    const ids = new Map(
                        Object.entries(saved.names || {}).map(([id, name]) => [
                            id,
                            data.objects.find((object) => object.name === name)?.id || id,
                        ])
                    );
                    const remap = (value) =>
                        typeof value === "string"
                            ? ids.get(value) ||
                              (value.startsWith("blend-") &&
                                  ids.has(value.slice(6)) &&
                                  "blend-" + ids.get(value.slice(6))) ||
                              value
                            : Array.isArray(value)
                              ? value.map(remap)
                              : value && typeof value === "object"
                                ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, remap(item)]))
                                : value;
                    edits = remap(edits);
                    edits.id = baseline.id;
                    edits.overrides = edits.overrides.map((record) => ({
                        ...record,
                        base:
                            baseline.fields.find((field) => JSON.stringify(field.path) === JSON.stringify(record.path))
                                ?.value ?? record.base,
                    }));
                }
                return { baseline, revision: 0, edits };
            },
            save: async (revision, edits) => {
                native({
                    action: "editor-state",
                    editor: {
                        edits: {
                            ...edits,
                            overrides: edits.overrides.filter((record) => record.path.includes("director")),
                        },
                        names: Object.fromEntries(snapshot.objects.map((object) => [object.id, object.name])),
                    },
                });
                return { revision: revision + 1 };
            },
        },
        project: {
            id: `blend-${data.sessionId}`,
            name: data.sceneName,
            scenes: [
                {
                    id: "blend",
                    name: data.sceneName,
                    createScene({ asset: a }) {
                        asset = a;
                        scene = new T.Scene();
                        scene.background = new T.Color("#202020");
                        const world = new T.Group();
                        world.rotation.x = -Math.PI / 2;
                        scene.add(world);
                        scene.add(new T.HemisphereLight(0xffffff, 0x444444, 3));
                        const light = new T.DirectionalLight(0xffffff, 3);
                        light.position.set(3, 6, 4);
                        scene.add(light);
                        const camera = new T.PerspectiveCamera(45, 1, 0.01, 100000);
                        camera.position.set(6, 4, 7);
                        camera.lookAt(0, 0, 0);
                        for (const source of data.objects) {
                            let object;
                            if (source.geometry) {
                                const g = geometry(source.geometry);
                                if (source.geometry.primitive === "lines")
                                    object = new T.LineSegments(
                                        g,
                                        new T.LineBasicMaterial({ color: material(source.geometry).color })
                                    );
                                else if (source.geometry.primitive === "points")
                                    object = new T.Points(
                                        g,
                                        new T.PointsMaterial({ color: material(source.geometry).color, size: 0.035 })
                                    );
                                else
                                    object = new T.Mesh(
                                        g,
                                        source.geometry.materials.length > 1
                                            ? source.geometry.materials.map((m) => material({ materials: [m] }))
                                            : material(source.geometry)
                                    );
                            } else if (source.type === "CAMERA") {
                                const c = source.camera;
                                object =
                                    c?.type === "ORTHO"
                                        ? new T.OrthographicCamera(
                                              -Number(c.orthoScale || 10) / 2,
                                              Number(c.orthoScale || 10) / 2,
                                              Number(c.orthoScale || 10) / 2,
                                              -Number(c.orthoScale || 10) / 2,
                                              Number(c.clipStart || 0.01),
                                              Number(c.clipEnd || 100000)
                                          )
                                        : new T.PerspectiveCamera(
                                              (2 *
                                                  Math.atan(
                                                      (Number(c?.sensorHeight) || 24) / (2 * (Number(c?.lens) || 50))
                                                  ) *
                                                  180) /
                                                  Math.PI,
                                              1,
                                              0.01,
                                              100000
                                          );
                            } else if (source.type === "LIGHT") object = new T.PointLight(0xffffff, 0);
                            else object = new T.Group();
                            object.name = source.name;
                            apply(source, object);
                            world.add(object);
                            objects.set(source.id, object);
                            a.register(source.id, object, { name: source.name });
                            const track = data.animation?.tracks.find((t) => t.objectId === source.id);
                            if (track) {
                                a.registerAnimation(`blend-${source.id}`, {
                                    name: track?.action || source.name,
                                    objectId: source.id,
                                    duration: Math.max(
                                        0.1,
                                        ((data.animation?.end || 250) - (data.animation?.start || 1)) /
                                            (data.animation?.fps || 24)
                                    ),
                                    sample() {},
                                });
                            }
                        }
                        const bounds = new T.Box3().setFromObject(world);
                        if (!bounds.isEmpty()) {
                            const center = bounds.getCenter(new T.Vector3()),
                                size = bounds.getSize(new T.Vector3());
                            const distance = Math.max(size.x, size.y, size.z, 1) * 1.6;
                            camera.position
                                .copy(center)
                                .add(new T.Vector3(distance * 0.8, distance * 0.55, distance * 0.8));
                            camera.lookAt(center);
                        }
                        scene.updateMatrixWorld(true);
                        const nativeCamera =
                            data.objects.find((object) => object.id === data.animation?.cameraId) ||
                            data.objects.find((object) => object.type === "CAMERA" && object.visible) ||
                            data.objects.find((object) => object.type === "CAMERA");
                        const shotCameraId = nativeCamera?.id || "blend-preview-camera";
                        const shotCamera = objects.get(shotCameraId) || camera;
                        if (!nativeCamera) a.register(shotCameraId, shotCamera, { name: "Preview camera" });
                        const shotPosition = shotCamera.getWorldPosition(new T.Vector3());
                        const shotTarget = shotPosition
                            .clone()
                            .add(
                                shotCamera
                                    .getWorldDirection(new T.Vector3())
                                    .multiplyScalar(
                                        Math.max(1, shotPosition.distanceTo(bounds.getCenter(new T.Vector3())))
                                    )
                            );
                        a.registerShot("blend-camera-shot", {
                            name: "Camera",
                            camera: shotCameraId,
                            duration: Math.max(
                                0.1,
                                ((data.animation?.end || 250) - (data.animation?.start || 1)) /
                                    (data.animation?.fps || 24)
                            ),
                            position: shotPosition.toArray(),
                            lookAt: shotTarget.toArray(),
                        });
                        a.registerTrack("blend-camera-track", {
                            type: "shot",
                            name: "Camera",
                            clips: [{ id: "blend-camera-clip", shotId: "blend-camera-shot" }],
                        });
                        a.discoverSceneEntities = () => [];
                        a.subscribe((event) => {
                            if (event.type === "change") edits();
                        });
                        return { scene, camera };
                    },
                },
            ],
        },
    });
    send({ type: "local-ready" });
    host.select(data.activeObjectId);
    applying = false;
}
async function sync(data) {
    if (!host || signature !== sceneSignature(data)) {
        await mount(data);
        return;
    }
    applying = true;
    try {
        for (const source of data.objects) {
            const object = objects.get(source.id),
                old = snapshot.objects.find((o) => o.id === source.id);
            if (!object) continue;
            if (source.geometry && source.geometryRevision !== old?.geometryRevision) {
                object.geometry?.dispose();
                object.geometry = geometry(source.geometry);
                if (object.material?.color) {
                    const m = source.geometry.materials[0];
                    if (m) {
                        object.material.color.setRGB(...m.color.slice(0, 3));
                        object.material.roughness = m.roughness;
                        object.material.metalness = m.metalness;
                    }
                }
            }
            if (!host.currentEditor.dragging || host.currentEditor.selectedId !== source.id) apply(source, object);
        }
        snapshot = data;
        if (host.currentEditor.selectedId !== data.activeObjectId) {
            selection = data.activeObjectId;
            host.select(data.activeObjectId);
        }
        asset._emit("registry");
        host.currentEditor.refreshProject();
    } finally {
        applying = false;
    }
}
addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.source !== parent) return;
    const message = event.data;
    if (message?.kind === "blend-snapshot") {
        latestSnapshot = message.snapshot;
        if (!pending) {
            pending = true;
            (async () => {
                while (latestSnapshot) {
                    const data = latestSnapshot;
                    latestSnapshot = null;
                    try {
                        await sync(data);
                    } catch (error) {
                        send({ type: "local-error", message: error.message });
                    }
                }
                pending = false;
            })();
        }
        return;
    }
    if (message?.kind !== "kimi-local-command") return;
    const command = message.command;
    if (command.type === "playback" && command.action === "seek") native({ action: "playback", command });
    receive?.(command);
});
send({ type: "blend-ready" });
